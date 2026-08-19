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
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { UserService } from './user.service';
import { User } from '@app/entities/user.entity';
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
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
        addSelect: jest.fn().mockReturnThis(),
      })),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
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
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn(() => ({
              connect: jest.fn(),
              startTransaction: jest.fn(),
              commitTransaction: jest.fn(),
              rollbackTransaction: jest.fn(),
              release: jest.fn(),
              manager: {
                save: jest.fn(),
                create: jest.fn(),
              },
            })),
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

      mockUserRepository.findOneBy
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      mockUserRepository.create.mockReturnValue({ ...mockUser, ...dto });
      mockUserRepository.save.mockResolvedValue({ ...mockUser, ...dto });

      const result = await service.create(dto, 'operator_123');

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

      mockUserRepository.findOneBy.mockResolvedValueOnce(mockUser);

      await expect(service.create(dto, 'operator_123')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOne', () => {
    it('应该返回用户详情', async () => {
      mockUserRepository.findOneBy.mockResolvedValue(mockUser);

      const result = await service.findOne('user_123');

      expect(result).toEqual(mockUser);
    });

    it('用户不存在时应该抛出异常', async () => {
      mockUserRepository.findOneBy.mockResolvedValue(null);

      await expect(service.findOne('not_exist')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('应该返回用户列表', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockUser], 1]),
      };

      mockUserRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.list).toBeDefined();
      expect(result.total).toBe(1);
    });
  });
});