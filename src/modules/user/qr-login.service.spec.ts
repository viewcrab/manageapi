// modules/user/qr-login.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { QrLoginService, QrSession } from './qr-login.service';
import { UserService } from './user.service';
import { JwtService } from '@nestjs/jwt';

function makeSession(overrides: Partial<QrSession> = {}): QrSession {
  return {
    status: 'pending',
    expiresAt: Date.now() + 100_000,
    ...overrides,
  };
}

describe('QrLoginService', () => {
  let service: QrLoginService;
  let redis: any;
  let userService: any;
  let jwtService: any;

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      setex: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      keys: jest.fn(),
    };
    userService = {
      findOne: jest.fn(),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('mock_token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QrLoginService,
        { provide: 'REDIS_CLIENT', useValue: redis },
        { provide: UserService, useValue: userService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<QrLoginService>(QrLoginService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('创建 pending 会话并写入 Redis', async () => {
      const result = await service.create();
      expect(result).toHaveProperty('ticket');
      expect(result.expireIn).toBe(300);
      expect(redis.setex).toHaveBeenCalledWith(
        `qr:session:${result.ticket}`,
        300,
        expect.any(String),
      );
    });
  });

  describe('getStatus', () => {
    it('会话不存在返回 expired', async () => {
      redis.get.mockResolvedValue(null);
      const result = await service.getStatus('t1');
      expect(result.status).toBe('expired');
    });

    it('已过期会话被删除并返回 expired', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ expiresAt: Date.now() - 1000 })),
      );
      const result = await service.getStatus('t1');
      expect(result.status).toBe('expired');
      expect(redis.del).toHaveBeenCalledWith('qr:session:t1');
    });

    it('scanned 状态返回用户信息', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(
          makeSession({
            status: 'scanned',
            userCode: 'zhangsan',
            name: '张三',
          }),
        ),
      );
      const result = await service.getStatus('t1');
      expect(result.status).toBe('scanned');
      expect(result.userCode).toBe('zhangsan');
    });

    it('confirmed 状态签发 token', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(
          makeSession({
            status: 'confirmed',
            userId: 'u1',
            userCode: 'zhangsan',
            mobile: '138',
          }),
        ),
      );
      const result = await service.getStatus('t1');
      expect(result.status).toBe('confirmed');
      expect(result.token).toBe('mock_token');
      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'u1', mobile: '138' }),
        expect.any(Object),
      );
    });

    it('confirmed 但缺 mobile 时回查用户并回写会话', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(
          makeSession({
            status: 'confirmed',
            userId: 'u1',
            userCode: 'zhangsan',
          }),
        ),
      );
      userService.findOne.mockResolvedValue({ id: 'u1', mobile: '139' });
      const result = await service.getStatus('t1');
      expect(userService.findOne).toHaveBeenCalledWith('u1');
      expect(result.token).toBe('mock_token');
      // 第二次 get 需要读到回写后的 mobile —— 断言会话被重存
      expect(redis.setex).toHaveBeenCalled();
    });

    it('pending 状态原样返回', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ status: 'pending' })),
      );
      const result = await service.getStatus('t1');
      expect(result.status).toBe('pending');
    });
  });

  describe('scan', () => {
    it('会话不存在抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(null);
      await expect(service.scan('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('会话已过期抛出 BadRequest 并删除', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ expiresAt: Date.now() - 1000 })),
      );
      await expect(service.scan('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
      expect(redis.del).toHaveBeenCalled();
    });

    it('非 pending 状态重复扫码抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ status: 'scanned' })),
      );
      await expect(service.scan('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('用户不存在抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(JSON.stringify(makeSession()));
      userService.findOne.mockResolvedValue(null);
      await expect(service.scan('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('扫码成功写入用户信息', async () => {
      redis.get.mockResolvedValue(JSON.stringify(makeSession()));
      userService.findOne.mockResolvedValue({
        id: 'u1',
        userCode: 'zhangsan',
        nickname: '小张',
        name: '张三',
        avatar: '',
        mobile: '138',
      });
      const result = await service.scan('t1', 'u1');
      expect(result.status).toBe('scanned');
      expect(redis.setex).toHaveBeenCalledWith(
        expect.stringContaining('t1'),
        expect.any(Number),
        expect.stringContaining('"status":"scanned"'),
      );
    });
  });

  describe('confirm', () => {
    it('会话不存在抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(null);
      await expect(service.confirm('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('未扫码先确认抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(JSON.stringify(makeSession()));
      await expect(service.confirm('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('确认用户与扫码用户不一致抛出 BadRequest', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ status: 'scanned', userId: 'u_other' })),
      );
      await expect(service.confirm('t1', 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('确认成功', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify(makeSession({ status: 'scanned', userId: 'u1' })),
      );
      const result = await service.confirm('t1', 'u1');
      expect(result.status).toBe('confirmed');
      expect(redis.setex).toHaveBeenCalled();
    });
  });

  describe('cancel / cleanupExpired / cron', () => {
    it('cancel 删除会话', async () => {
      await service.cancel('t1');
      expect(redis.del).toHaveBeenCalledWith('qr:session:t1');
    });

    it('cleanupExpired 无 key 返回 0', async () => {
      redis.keys.mockResolvedValue([]);
      expect(await service.cleanupExpired()).toBe(0);
    });

    it('cleanupExpired 清理过期会话', async () => {
      redis.keys.mockResolvedValue(['qr:session:t1', 'qr:session:t2']);
      redis.get
        .mockResolvedValueOnce(
          JSON.stringify(makeSession({ expiresAt: Date.now() - 1000 })),
        )
        .mockResolvedValueOnce(
          JSON.stringify(makeSession({ expiresAt: Date.now() + 100_000 })),
        );
      expect(await service.cleanupExpired()).toBe(1);
      expect(redis.del).toHaveBeenCalledWith('qr:session:t1');
    });

    it('cleanupExpired 清理无效 JSON 数据', async () => {
      redis.keys.mockResolvedValue(['qr:session:bad']);
      redis.get.mockResolvedValue('not-json');
      expect(await service.cleanupExpired()).toBe(1);
    });

    it('handleCronCleanup 委托 cleanupExpired', async () => {
      redis.keys.mockResolvedValue([]);
      await expect(service.handleCronCleanup()).resolves.toBeUndefined();
    });
  });
});
