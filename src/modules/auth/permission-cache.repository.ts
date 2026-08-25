// permission-cache.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { UserRole } from './entities/user-role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Role } from './entities/role.entity';
import { RoleApiPermission } from './entities/role-api-permission.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';

/**
 * 权限缓存仓储层：封装 UserRole / RoleResource / Role / RoleApiPermission / Resource 的数据访问。
 * Service 只依赖本类 + Redis，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class PermissionCacheRepository {
  constructor(
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(RoleResource)
    private readonly roleResourceRepo: Repository<RoleResource>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(RoleApiPermission)
    private readonly apiPermRepo: Repository<RoleApiPermission>,
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
  ) {}

  /** 用户全部角色（select 投影，仅 roleId） */
  findRoleIdsByUserId(userId: string): Promise<UserRole[]> {
    return this.userRoleRepo.find({
      where: { userId },
      select: ['roleId'],
    });
  }

  /** 批量角色的资源授权记录 */
  findRoleResourcesByRoleIds(roleIds: string[]): Promise<RoleResource[]> {
    if (roleIds.length === 0) return Promise.resolve([]);
    return this.roleResourceRepo.find({
      where: roleIds.map((roleId) => ({ roleId })),
    });
  }

  /** 按 ID 批量查 ELEMENT 资源（解析权限码） */
  findElementsByIds(ids: string[]): Promise<Resource[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.resourceRepo.find({
      where: { id: In(ids), type: 'ELEMENT' },
    });
  }

  /** 批量角色的「接口权限」码绑定（role_api_permission） */
  findApiPermsByRoleIds(roleIds: string[]): Promise<RoleApiPermission[]> {
    if (roleIds.length === 0) return Promise.resolve([]);
    return this.apiPermRepo.find({
      where: { roleId: In(roleIds) },
    });
  }

  /** 统计启用管理员角色数（判断超级管理员） */
  countAdminRoles(roleIds: string[]): Promise<number> {
    if (roleIds.length === 0) return Promise.resolve(0);
    return this.roleRepo.count({
      where: { id: In(roleIds), roleType: 'ADMIN', enabled: 'Y' },
    });
  }

  /** 角色下全部用户（批量清缓存用） */
  findUserIdsByRoleId(roleId: string): Promise<UserRole[]> {
    return this.userRoleRepo.find({
      where: { roleId },
      select: ['userId'],
    });
  }

  /** 全部启用资源（管理员菜单树下发，含 ELEMENT） */
  findEnabledResources(system?: string): Promise<Resource[]> {
    const whereAll: Record<string, unknown> = {
      enabled: 'Y',
      type: In(['MENU', 'PAGE', 'ELEMENT']),
    };
    if (system) {
      whereAll.system = system;
    }
    return this.resourceRepo.find({
      where: whereAll,
      order: { sort: 'ASC' },
    });
  }

  /** 按 ID 查父级 pid（向上递归拼完整树用） */
  findEnabledPidsByIds(ids: string[]): Promise<Resource[]> {
    return this.resourceRepo.find({
      where: {
        id: In(ids),
        enabled: 'Y',
      },
      select: ['pid'],
    });
  }

  /** 按 ID 批量查启用资源（含 ELEMENT，可选 system 过滤） */
  findEnabledResourcesByIds(
    ids: string[],
    system?: string,
  ): Promise<Resource[]> {
    const whereCondition: Record<string, unknown> = {
      id: In(ids),
      enabled: 'Y',
      type: In(['MENU', 'PAGE', 'ELEMENT']),
    };
    if (system) {
      whereCondition.system = system;
    }
    return this.resourceRepo.find({
      where: whereCondition,
      order: { sort: 'ASC' },
    });
  }
}
