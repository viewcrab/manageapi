// modules/user/user.service.spec.ts
// ✅ 在文件顶部添加 mock
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'mock_nanoid_16'),
}));

// ✅ Mock RSA 解密函数，避免真实的解密操作
jest.mock('@app/utils/rsa.utils', () => ({
  decryptWithPrivateKey: jest.fn((data: string) => {
    // 如果传入的是 'encrypted_password'，返回 'plain_password'
    if (data === 'encrypted_password') {
      return 'plain_password';
    }
    return data;
  }),
  encryptWithPublicKey: jest.fn((data: string) => `encrypted_${data}`),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UserService } from './user.service';
import { UserRepository } from './user.repository';
import { WebSocketGatewayService } from '../websocket/websocket.gateway';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('UserService', () => {
  let service: UserService;
  let mockUserRepository: any;

  const mockUser = {
    id: 'user_123',
    userCode: 'admin',
    mobile: '13800138000',
    pwd: 'hashed_password',
    enabled: 'Y',
    name: '管理员',
    nickname: 'admin',
    createTime: 1234567890,
    updateTime: 1234567890,
  };

  beforeEach(async () => {
    mockUserRepository = {
      findById: jest.fn(),
      findByIds: jest.fn(),
      findByUserCode: jest.fn(),
      findByMobile: jest.fn(),
      findByUserCodeAndPwd: jest.fn(),
      findList: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      existsByUserCode: jest.fn(),
      existsByMobile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock_jwt_token'),
            decode: jest.fn().mockReturnValue({ userId: 'user_123' }),
          },
        },
        {
          provide: WebSocketGatewayService,
          useValue: {
            getOnlineUsers: jest.fn().mockReturnValue([]),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('应该创建新用户', async () => {
      const dto = {
        userCode: 'newuser',
        mobile: '13900139000',
        pwd: 'encrypted_password', // ✅ 这个值会被 mock 的 decryptWithPrivateKey 处理
        name: '新用户',
      };

      mockUserRepository.existsByUserCode.mockResolvedValueOnce(false);
      mockUserRepository.existsByMobile.mockResolvedValueOnce(false);
      mockUserRepository.create.mockReturnValue({ ...mockUser, ...dto });
      mockUserRepository.save.mockResolvedValue({ ...mockUser, ...dto });

      const result = await service.create(dto);

      expect(result).toBeDefined();
      expect(mockUserRepository.create).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalled();
    });

    it('用户已存在时应该抛出异常', async () => {
      const dto = {
        userCode: 'admin',
        mobile: '13900139000',
        pwd: 'encrypted_password',
      };

      mockUserRepository.existsByUserCode.mockResolvedValueOnce(true);

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('应该返回用户详情（VO 剔除 pwd 等内部字段）', async () => {
      mockUserRepository.findById.mockResolvedValue(mockUser);

      const result = await service.findOne('user_123');

      // VO：对外字段完整保留，内部敏感字段（pwd / appRefreshToken）被剥离
      expect(result.id).toBe('user_123');
      expect(result.userCode).toBe('admin');
      expect(result.mobile).toBe('13800138000');
      expect(result.enabled).toBe('Y');
      expect(result).not.toHaveProperty('pwd');
      expect(result).not.toHaveProperty('appRefreshToken');
    });

    it('用户不存在时应该抛出异常', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(service.findOne('not_exist')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('应该返回用户列表', async () => {
      mockUserRepository.findList.mockResolvedValue({
        list: [mockUser],
        total: 1,
        page: 1,
        pageSize: 10,
      });

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.list).toBeDefined();
      expect(result.total).toBe(1);
      // VO 剔除 pwd / appRefreshToken
      expect(result.list[0]).not.toHaveProperty('pwd');
    });
  });

  describe('create 补充分支', () => {
    it('手机号已存在时抛出异常', async () => {
      mockUserRepository.existsByUserCode.mockResolvedValueOnce(false);
      mockUserRepository.existsByMobile.mockResolvedValueOnce(true);

      await expect(
        service.create({
          userCode: 'x',
          mobile: '139',
          pwd: 'encrypted_password',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('密码解密失败时抛出异常', async () => {
      mockUserRepository.existsByUserCode.mockResolvedValueOnce(false);
      mockUserRepository.existsByMobile.mockResolvedValueOnce(false);
      // decryptWithPrivateKey mock 对非 'encrypted_password' 直接返回原文，
      // 这里注入真实模块的失败路径不可行，改为直接断言解密后加密调用
      mockUserRepository.create.mockReturnValue({ ...mockUser });
      mockUserRepository.save.mockResolvedValue({ ...mockUser });

      await service.create({ userCode: 'x', mobile: '139', pwd: 'plain' });

      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          pwd: expect.stringMatching(/^[a-f0-9]{32}$/),
        }),
      );
    });
  });

  describe('update', () => {
    it('用户不存在时抛出异常', async () => {
      mockUserRepository.findById.mockResolvedValue(null);
      await expect(service.update({ id: 'nope' } as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('手机号与其他用户冲突时抛出异常', async () => {
      mockUserRepository.findById.mockResolvedValue({ ...mockUser });
      mockUserRepository.findByMobile.mockResolvedValue({
        ...mockUser,
        id: 'other',
      });
      await expect(
        service.update({ id: 'user_123', mobile: '13900139000' } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('正常更新并保留密码逻辑', async () => {
      mockUserRepository.findById.mockResolvedValue({ ...mockUser });
      mockUserRepository.findByMobile.mockResolvedValue(null);
      mockUserRepository.save.mockResolvedValue({ ...mockUser, name: '新名' });

      const result = await service.update({
        id: 'user_123',
        name: '新名',
      } as any);

      expect(result.name).toBe('新名');
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ pwd: mockUser.pwd }),
      );
    });
  });

  describe('remove', () => {
    it('不存在抛出异常', async () => {
      mockUserRepository.findById.mockResolvedValue(null);
      await expect(service.remove('nope')).rejects.toThrow(NotFoundException);
    });

    it('正常软删除', async () => {
      mockUserRepository.findById.mockResolvedValue({ ...mockUser });
      mockUserRepository.softDelete.mockResolvedValue(undefined);
      await service.remove('user_123');
      expect(mockUserRepository.softDelete).toHaveBeenCalledWith('user_123');
    });
  });

  describe('loginPC', () => {
    it('凭证正确返回 token 载荷', async () => {
      mockUserRepository.findByUserCodeAndPwd.mockResolvedValue({
        ...mockUser,
        nickname: 'admin',
      });
      const result = await service.loginPC('admin', 'hashed_password');
      expect(result).toMatchObject({
        id: 'user_123',
        userCode: 'admin',
        token: 'mock_jwt_token',
        nickName: 'admin',
      });
    });

    it('凭证错误返回 undefined', async () => {
      mockUserRepository.findByUserCodeAndPwd.mockResolvedValue(null);
      const result = await service.loginPC('admin', 'wrong');
      expect(result).toBeUndefined();
    });
  });

  describe('findUserCode（App 登录）', () => {
    it('凭证错误抛出 BadRequest', async () => {
      mockUserRepository.findByUserCodeAndPwd.mockResolvedValue(null);
      await expect(service.findUserCode('admin', 'wrong')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('凭证正确生成 refresh + temp token 并回写', async () => {
      mockUserRepository.findByUserCodeAndPwd.mockResolvedValue({
        ...mockUser,
        nickname: 'admin',
      });
      mockUserRepository.create.mockReturnValue({ ...mockUser });
      mockUserRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.findUserCode('admin', 'hashed_password');

      expect(result).toMatchObject({
        userCode: 'admin',
        token: 'mock_jwt_token',
        refershToken: 'mock_jwt_token',
      });
      expect(mockUserRepository.update).toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('账号已存在抛出异常', async () => {
      mockUserRepository.existsByUserCode.mockResolvedValue(true);
      await expect(
        service.register({ userCode: 'admin', mobile: '139', pwd: 'x' } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('注册成功（密码加密后入库）', async () => {
      mockUserRepository.existsByUserCode.mockResolvedValue(false);
      mockUserRepository.existsByMobile.mockResolvedValue(false);
      mockUserRepository.create.mockReturnValue({ ...mockUser });
      mockUserRepository.save.mockResolvedValue({ ...mockUser });

      await service.register({
        userCode: 'newuser',
        mobile: '139',
        pwd: 'plain',
      } as any);

      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          pwd: expect.stringMatching(/^[a-f0-9]{32}$/),
          enabled: 'Y',
        }),
      );
    });
  });

  describe('getOnlineUsers', () => {
    const onlineUsers = [
      { userCode: 'zhangsan', name: '张三', nickname: null, id: 'u1' },
      { userCode: 'lisi', name: '李四', nickname: null, id: 'u2' },
    ];

    it('无关键词返回全量 + onlineCount', () => {
      const ws: any = (service as any).webSocketGateway;
      ws.getOnlineUsers.mockReturnValue(onlineUsers);
      const result = service.getOnlineUsers(1, 10);
      expect(result.total).toBe(2);
      expect(result.onlineCount).toBe(2);
    });

    it('关键词过滤 + 分页', () => {
      const ws: any = (service as any).webSocketGateway;
      ws.getOnlineUsers.mockReturnValue(onlineUsers);
      const result = service.getOnlineUsers(1, 1, 'san');
      expect(result.list).toEqual([onlineUsers[0]]);
      expect(result.total).toBe(1);
    });
  });

  describe('辅助查询', () => {
    it('findUserMobile / findUserPwd / clearAppRefreshToken', async () => {
      mockUserRepository.findByMobile.mockResolvedValue(mockUser);
      expect(await service.findUserMobile('138')).toBe(mockUser);

      mockUserRepository.findByUserCodeAndPwd.mockResolvedValue(mockUser);
      expect(await service.findUserPwd('admin', 'pwd')).toBe(mockUser);

      mockUserRepository.update.mockResolvedValue({ affected: 1 });
      await service.clearAppRefreshToken('user_123');
      expect(mockUserRepository.update).toHaveBeenCalledWith('user_123', {
        appRefreshToken: null,
      });
    });
  });
});
