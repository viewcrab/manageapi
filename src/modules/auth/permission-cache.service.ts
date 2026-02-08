import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { UserRole } from './entities/user-role.entity';
import { RoleResource } from './entities/role-resource.entity';

// 用户权限缓存数据结构
export interface UserPermissions {
  userId: string;
  roleIds: string[];
  resourceIds: string[]; // 菜单权限
  elementIds: string[];  // 按钮/元素权限
  cachedAt: number;
}

@Injectable()
export class PermissionCacheService {
  // 缓存 key 前缀
  private readonly CACHE_KEY_PREFIX = 'user:permissions:';

  constructor(
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,
    @InjectRepository(RoleResource)
    private roleResourceRepo: Repository<RoleResource>,
    private dataSource: DataSource,
  ) {}

  // 生成缓存 key
  private getCacheKey(userId: string): string {
    return `${this.CACHE_KEY_PREFIX}${userId}`;
  }

  // 从数据库查询用户权限
  async queryUserPermissionsFromDb(userId: string): Promise<UserPermissions> {
    // 1. 查询用户的所有角色
    const userRoles = await this.userRoleRepo.find({
      where: { userId },
      select: ['roleId'],
    });
    const roleIds = userRoles.map(ur => ur.roleId);

    // 2. 查询这些角色的所有权限
    const resourceIds: string[] = [];
    const elementIds: string[] = [];

    if (roleIds.length > 0) {
      const roleResources = await this.roleResourceRepo.find({
        where: roleIds.map(roleId => ({ roleId })),
      });

      roleResources.forEach(rr => {
        if (rr.resourceIds) {
          resourceIds.push(...rr.resourceIds);
        }
        if (rr.elementIds) {
          elementIds.push(...rr.elementIds);
        }
      });
    }

    // 去重
    const uniqueResourceIds = [...new Set(resourceIds)];
    const uniqueElementIds = [...new Set(elementIds)];

    return {
      userId,
      roleIds,
      resourceIds: uniqueResourceIds,
      elementIds: uniqueElementIds,
      cachedAt: Date.now(),
    };
  }

  // 缓存用户权限
  async cacheUserPermissions(userId: string): Promise<UserPermissions> {
    const permissions = await this.queryUserPermissionsFromDb(userId);

    console.log(permissions);
    const cacheKey = this.getCacheKey(userId);
    
    // 缓存1小时
    await this.cacheManager.set(cacheKey, permissions, 3600 * 1000);
    
    return permissions;
  }

  // 获取用户权限（先查缓存，再查数据库）
  async getUserPermissions(userId: string): Promise<UserPermissions | null> {
    const cacheKey = this.getCacheKey(userId);
    
    // 1. 先查缓存
    const cached = await this.cacheManager.get<UserPermissions>(cacheKey);
    if (cached) {
      return cached;
    }

    // 2. 缓存未命中，查数据库并缓存
    return this.cacheUserPermissions(userId);
  }

  // 清除用户权限缓存
  async clearUserPermissions(userId: string): Promise<void> {
    const cacheKey = this.getCacheKey(userId);
    await this.cacheManager.del(cacheKey);
  }

  // 批量清除缓存（当角色权限变更时调用）
  async clearPermissionsByRoleId(roleId: string): Promise<void> {
    // 查询该角色下的所有用户
    const userRoles = await this.userRoleRepo.find({
      where: { roleId },
      select: ['userId'],
    });

    // 清除这些用户的缓存
    for (const ur of userRoles) {
      await this.clearUserPermissions(ur.userId);
    }
  }

  // 检查用户是否有某个资源权限
  async hasResourcePermission(userId: string, resourceId: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    if (!permissions) return false;
    return permissions.resourceIds.includes(resourceId);
  }

  // 检查用户是否有某个元素权限
  async hasElementPermission(userId: string, elementId: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    if (!permissions) return false;
    return permissions.elementIds.includes(elementId);
  }
}
