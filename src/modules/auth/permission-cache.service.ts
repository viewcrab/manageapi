import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import Redis from 'ioredis';
import { UserRole } from './entities/user-role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Role } from '@app/modules/auth/entities/role.entity';
import { RoleApiPermission } from './entities/role-api-permission.entity';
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
  elementIds: string[]; // 按钮/元素权限（资源ID）
  elementCodes: string[]; // 按钮/元素权限码（ELEMENT 的 resourceCode + role_api_permission 接口权限码）
  apiPermissionCodes: string[]; // 独立「接口权限」码（role_api_permission，非菜单授权）
  isAdmin: boolean; // 是否超级管理员（任一角色 role_type = ADMIN）
  cachedAt: number;
}

@Injectable()
export class PermissionCacheService {
  private readonly logger = new Logger(PermissionCacheService.name);
  
  // 缓存 key 前缀
  private readonly CACHE_KEY_PREFIX = 'user:permissions:';
  // 缓存过期时间：15分钟（秒）
  private readonly CACHE_TTL_SECONDS = 15 * 60;

  constructor(
    @Inject('REDIS_CLIENT')
    private readonly redis: Redis,
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,
    @InjectRepository(RoleResource)
    private roleResourceRepo: Repository<RoleResource>,
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
    @InjectRepository(RoleApiPermission)
    private apiPermRepo: Repository<RoleApiPermission>,
    @InjectRepository(Resource)
    private resourceRepo: Repository<Resource>,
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

    // 3. 解析 ELEMENT 资源 → 权限码列表（供 @RequirePermission 守卫按码校验）
    const elementCodes: string[] = [];
    if (uniqueElementIds.length > 0) {
      const elements = await this.resourceRepo.find({
        where: { id: In(uniqueElementIds), type: 'ELEMENT' },
      });
      elements.forEach((e) => {
        if (e.resourceCode) elementCodes.push(e.resourceCode);
      });
    }

    // 3.1 合并「角色接口权限」码（role_api_permission，独立于菜单的接口权限）
    //     —— 既并入 elementCodes 供守卫校验，也单独保留 apiPermissionCodes 供前端按钮显隐下发
    const apiPermissionCodes: string[] = [];
    if (roleIds.length > 0) {
      const apiPerms = await this.apiPermRepo.find({
        where: { roleId: In(roleIds) },
      });
      apiPerms.forEach((p) => {
        apiPermissionCodes.push(p.permissionCode);
        elementCodes.push(p.permissionCode);
      });
    }
    const uniqueApiPermissionCodes = [...new Set(apiPermissionCodes)];
    const uniqueElementCodes = [...new Set(elementCodes)];

    // 4. 判断是否超级管理员（任一启用角色 role_type = ADMIN）
    let isAdmin = false;
    if (roleIds.length > 0) {
      const adminRoles = await this.roleRepo.count({
        where: { id: In(roleIds), roleType: 'ADMIN', enabled: 'Y' },
      });
      isAdmin = adminRoles > 0;
    }

    return {
      userId,
      roleIds,
      resourceIds: uniqueResourceIds,
      elementIds: uniqueElementIds,
      elementCodes: uniqueElementCodes,
      apiPermissionCodes: uniqueApiPermissionCodes,
      isAdmin,
      cachedAt: Date.now(),
    };
  }

  // 缓存用户权限（使用 Redis，15分钟过期）
  async cacheUserPermissions(userId: string): Promise<UserPermissions> {
    const permissions = await this.queryUserPermissionsFromDb(userId);
    const cacheKey = this.getCacheKey(userId);

    try {
      // 序列化并存入 Redis，设置 15 分钟过期
      await this.redis.set(
        cacheKey,
        JSON.stringify(permissions),
        'EX',
        this.CACHE_TTL_SECONDS,
      );
      this.logger.debug(`缓存用户权限成功: ${userId}, TTL=${this.CACHE_TTL_SECONDS}s`);
    } catch (error) {
      this.logger.error(`缓存用户权限失败: ${userId}`, error);
    }

    return permissions;
  }

  // 获取用户权限（先查 Redis，再查数据库）
  async getUserPermissions(userId: string): Promise<UserPermissions | null> {
    const cacheKey = this.getCacheKey(userId);

    try {
      // 1. 先查 Redis
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as UserPermissions;
        this.logger.debug(`命中缓存: ${userId}`);
        return parsed;
      }
    } catch (error) {
      this.logger.error(`读取缓存失败: ${userId}`, error);
    }

    // 2. 缓存未命中，查数据库并缓存
    this.logger.debug(`缓存未命中，查询数据库: ${userId}`);
    return this.cacheUserPermissions(userId);
  }

  // 清除用户权限缓存
  async clearUserPermissions(userId: string): Promise<void> {
    const cacheKey = this.getCacheKey(userId);
    try {
      await this.redis.del(cacheKey);
      this.logger.debug(`清除用户缓存: ${userId}`);
    } catch (error) {
      this.logger.error(`清除缓存失败: ${userId}`, error);
    }
  }

  // 批量清除缓存（当角色权限变更时调用）
  async clearPermissionsByRoleId(roleId: string): Promise<void> {
    try {
      // 查询该角色下的所有用户
      const userRoles = await this.userRoleRepo.find({
        where: { roleId },
        select: ['userId'],
      });

      // 清除这些用户的缓存
      if (userRoles.length > 0) {
        const keys = userRoles.map((ur) => this.getCacheKey(ur.userId));
        if (keys.length > 0) {
          await this.redis.del(...keys);
          this.logger.debug(`批量清除缓存: roleId=${roleId}, 用户数=${keys.length}`);
        }
      }
    } catch (error) {
      this.logger.error(`批量清除缓存失败: roleId=${roleId}`, error);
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

  // 检查用户是否拥有任一权限码（供 @RequirePermission 守卫使用）
  async hasAnyPermissionByCodes(
    userId: string,
    codes: string[],
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    if (!permissions || !codes?.length) return false;
    return codes.some((c) => permissions.elementCodes.includes(c));
  }

  // 检查用户是否为超级管理员（任一角色 role_type = ADMIN）
  async isAdminUser(userId: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return permissions?.isAdmin ?? false;
  }

  // 获取用户「接口权限」码（role_api_permission，独立于菜单元素权限，供前端按钮显隐）
  async getUserApiPermissionCodes(userId: string): Promise<string[]> {
    const permissions = await this.getUserPermissions(userId);
    return permissions?.apiPermissionCodes || [];
  }

  // 获取用户的菜单树
  async getUserMenuTree(
    userId: string,
    system?: string,
  ): Promise<MenuTreeNode[]> {
    // 1. 获取用户权限
    const permissions = await this.queryUserPermissionsFromDb(userId);

    // 1.1 管理员（任一启用角色 role_type = ADMIN）：下发该系统的全部资源树（含全部 ELEMENT 权限码）
    if (permissions?.isAdmin) {
      const whereAll: any = {
        enabled: 'Y',
        type: In(['MENU', 'PAGE', 'ELEMENT']),
      };
      if (system) {
        whereAll.system = system;
      }
      const allResources = await this.resourceRepo.find({
        where: whereAll,
        order: { sort: 'ASC' },
      });
      return this.buildMenuTree(allResources);
    }

    if (
      !permissions ||
      (permissions.resourceIds.length === 0 && permissions.elementIds.length === 0)
    ) {
      return [];
    }

    // 2. 查询用户有权限的所有资源（MENU/PAGE + ELEMENT，ELEMENT 用于下发权限码给前端）
    const resourceIds = [
      ...permissions.resourceIds,
      ...permissions.elementIds,
    ];

    // 3. 向上递归查询所有父元素直到 pid 为空
    const allResourceIds = new Set<string>(resourceIds);
    let currentIds = [...resourceIds];

    while (currentIds.length > 0) {
      const parents = await this.resourceRepo.find({
        where: {
          id: In(currentIds),
          enabled: 'Y',
        },
        select: ['pid'],
      });

      const parentIds = parents
        .map((p) => p.pid)
        .filter((pid): pid is string => !!pid && !allResourceIds.has(pid));

      if (parentIds.length === 0) break;

      parentIds.forEach((id) => allResourceIds.add(id));
      currentIds = parentIds;
    }

    // 4. 查询所有资源（含 ELEMENT，前端据此收集权限码）
    const whereCondition: any = {
      id: In([...allResourceIds]),
      enabled: 'Y',
      type: In(['MENU', 'PAGE', 'ELEMENT']),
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

    resources.forEach((resource) => {
      const node = map.get(resource.id)!;
      if (resource.pid && map.has(resource.pid)) {
        const parent = map.get(resource.pid)!;
        parent.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    const cleanAndSort = (items: MenuTreeNode[]) => {
      items.forEach((item) => {
        if (item.children && item.children.length === 0) {
          delete item.children;
        } else if (item.children) {
          item.children.sort((a, b) => a.sort - b.sort);
          cleanAndSort(item.children);
        }
      });
      items.sort((a, b) => a.sort - b.sort);
    };
    cleanAndSort(roots);

    return roots;
  }
}