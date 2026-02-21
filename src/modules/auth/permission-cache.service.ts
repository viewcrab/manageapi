import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { UserRole } from './entities/user-role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';

// 菜单树节点接口
export interface MenuTreeNode {
  id: string;
  pid: string | null;
  resourceName: string;
  resourceCode?: string;
  resourcePath?: string;
  type: string;
  icon?: string;
  sort: number;
  extend?: Record<string, any>;
  children?: MenuTreeNode[];
}

// 用户权限缓存数据结构
export interface UserPermissions {
  userId: string;
  roleIds: string[];
  resourceIds: string[]; // 菜单权限
  elementIds: string[]; // 按钮/元素权限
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
    @InjectRepository(Resource)
    private resourceRepo: Repository<Resource>,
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
    const roleIds = userRoles.map((ur) => ur.roleId);

    // 2. 查询这些角色的所有权限
    const resourceIds: string[] = [];
    const elementIds: string[] = [];

    if (roleIds.length > 0) {
      const roleResources = await this.roleResourceRepo.find({
        where: roleIds.map((roleId) => ({ roleId })),
      });

      roleResources.forEach((rr) => {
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
  async hasResourcePermission(
    userId: string,
    resourceId: string,
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    if (!permissions) return false;
    return permissions.resourceIds.includes(resourceId);
  }

  // 检查用户是否有某个元素权限
  async hasElementPermission(
    userId: string,
    elementId: string,
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    if (!permissions) return false;
    return permissions.elementIds.includes(elementId);
  }

  // 获取用户的菜单树
  async getUserMenuTree(
    userId: string,
    system?: string,
  ): Promise<MenuTreeNode[]> {
    // 1. 获取用户权限
    const permissions = await this.queryUserPermissionsFromDb(userId);
    if (!permissions || permissions.resourceIds.length === 0) {
      return [];
    }

    // 2. 查询用户有权限的所有资源
    const resourceIds = [...permissions.resourceIds];

    // 3. 向上递归查询所有父元素直到 pid 为空
    const allResourceIds = new Set<string>(resourceIds);
    let currentIds = [...resourceIds];

    while (currentIds.length > 0) {
      // 查询当前这批资源的父元素
      const parents = await this.resourceRepo.find({
        where: {
          id: In(currentIds),
          enabled: 'Y',
        },
        select: ['pid'],
      });

      // 获取父ID列表（排除 null 和已存在的）
      const parentIds = parents
        .map((p) => p.pid)
        .filter((pid): pid is string => !!pid && !allResourceIds.has(pid));

      if (parentIds.length === 0) break;

      // 将父ID加入集合
      parentIds.forEach((id) => allResourceIds.add(id));
      currentIds = parentIds;
    }

    // 4. 查询所有资源（包括权限资源和父元素）
    const whereCondition: any = {
      id: In([...allResourceIds]),
      enabled: 'Y',
      type: In(['MENU', 'PAGE']),
    };

    if (system) {
      whereCondition.system = system;
    }

    const resources = await this.resourceRepo.find({
      where: whereCondition,
      order: { sort: 'ASC' },
    });

    // 5. 构建树形结构
    return this.buildMenuTree(resources);
  }

  // 构建菜单树
  private buildMenuTree(resources: Resource[]): MenuTreeNode[] {
    const map = new Map<string, MenuTreeNode>();
    const roots: MenuTreeNode[] = [];

    // 首先创建所有节点的映射
    resources.forEach((resource) => {
      map.set(resource.id, {
        id: resource.id,
        pid: resource.pid,
        resourceName: resource.resourceName,
        resourceCode: resource.resourceCode,
        resourcePath: resource.resourcePath,
        type: resource.type,
        icon: resource.icon,
        sort: resource.sort || 0,
        extend: resource.extend,
        children: [],
      });
    });

    // 然后构建树形结构
    resources.forEach((resource) => {
      const node = map.get(resource.id)!;
      if (resource.pid && map.has(resource.pid)) {
        const parent = map.get(resource.pid)!;
        parent.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    // 移除空的 children 数组并排序
    const cleanAndSort = (items: MenuTreeNode[]) => {
      items.forEach((item) => {
        if (item.children && item.children.length === 0) {
          delete item.children;
        } else if (item.children) {
          // 子节点排序
          item.children.sort((a, b) => a.sort - b.sort);
          cleanAndSort(item.children);
        }
      });
      // 根节点排序
      items.sort((a, b) => a.sort - b.sort);
    };
    cleanAndSort(roots);

    return roots;
  }
}
