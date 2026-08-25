// modules/auth/permission-cache.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PermissionCacheService } from './permission-cache.service';
import { PermissionCacheRepository } from './permission-cache.repository';
import { UserRole } from './entities/user-role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Role } from './entities/role.entity';
import { RoleApiPermission } from './entities/role-api-permission.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';

describe('PermissionCacheService', () => {
  let service: PermissionCacheService;
  // 显式声明 jest.Mock 形状，避免 jest.Mocked<Redis> 的 this 类型触发 unbound-method
  let mockRedis: {
    get: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  beforeEach(async () => {
    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionCacheService,
        PermissionCacheRepository,
        {
          provide: 'REDIS_CLIENT',
          useValue: mockRedis,
        },
        {
          provide: getRepositoryToken(UserRole),
          useValue: {
            find: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: getRepositoryToken(RoleResource),
          useValue: {
            find: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: getRepositoryToken(Role),
          useValue: {
            find: jest.fn().mockResolvedValue([]),
            count: jest.fn().mockResolvedValue(0),
          },
        },
        {
          provide: getRepositoryToken(RoleApiPermission),
          useValue: {
            find: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: getRepositoryToken(Resource),
          useValue: {
            find: jest.fn().mockResolvedValue([]),
          },
        },
      ],
    }).compile();

    service = module.get<PermissionCacheService>(PermissionCacheService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('getUserPermissions', () => {
    it('缓存命中时返回缓存数据', async () => {
      const mockPermissions = {
        userId: 'user_123',
        roleIds: ['role_1', 'role_2'],
        resourceIds: ['res_1', 'res_2'],
        elementIds: ['elem_1'],
        cachedAt: Date.now(),
      };

      mockRedis.get.mockResolvedValue(JSON.stringify(mockPermissions));

      const result = await service.getUserPermissions('user_123');

      expect(result).toEqual(mockPermissions);
      expect(mockRedis.get).toHaveBeenCalled();
    });

    it('缓存未命中时查询数据库并缓存', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockRedis.set.mockResolvedValue('OK');

      const result = await service.getUserPermissions('user_123');

      expect(result).toBeDefined();
      expect(mockRedis.set).toHaveBeenCalled();
    });
  });

  describe('clearUserPermissions', () => {
    it('应该清除用户缓存', async () => {
      mockRedis.del.mockResolvedValue(1);

      await service.clearUserPermissions('user_123');

      expect(mockRedis.del).toHaveBeenCalledWith(
        expect.stringContaining('user_123'),
      );
    });
  });
});
