// src/modules/auth/api-permission.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { RoleApiPermission } from './entities/role-api-permission.entity';
import { PermissionSyncService } from './permission-sync.service';
import { PermissionCacheService } from './permission-cache.service';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { Role } from './entities/role.entity';
import { CODE_NAMES, DOMAIN_NAMES } from './api-permission.constants';
import { getTimeInt } from '@app/utils';

export interface ApiPermissionItemVo {
  code: string;
  name: string;
}

export interface ApiPermissionGroupVo {
  domain: string;
  domainName: string;
  permissions: ApiPermissionItemVo[];
}

// 管理页展示项：额外带描述 + 被哪些角色授予
export interface ApiPermissionManageItemVo extends ApiPermissionItemVo {
  description?: string;
  roles: { id: string; roleName: string }[];
}

export interface ApiPermissionManageGroupVo {
  domain: string;
  domainName: string;
  permissions: ApiPermissionManageItemVo[];
}

/**
 * 接口权限服务（独立于菜单资源授权的一套接口权限）。
 * 权限码来源 = 后端所有 @RequirePermission 声明的码（PermissionSyncService 启动扫描）。
 */
@Injectable()
export class ApiPermissionService {
  constructor(
    @InjectRepository(RoleApiPermission)
    private readonly apiPermRepo: Repository<RoleApiPermission>,
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dataSource: DataSource,
    private readonly permissionSync: PermissionSyncService,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  // 读取权限码在 resource 表里的显示名（用户可在管理页编辑；未编辑则用默认中文名）
  private async buildNameMap(codes: string[]): Promise<Map<string, string>> {
    const nameByCode = new Map<string, string>();
    if (codes.length === 0) return nameByCode;
    const elements = await this.resourceRepo.find({
      where: { type: 'ELEMENT' as const, resourceCode: In(codes) },
      select: ['resourceCode', 'resourceName'],
    });
    elements.forEach((e) => {
      if (!e.resourceCode) return;
      const stored = e.resourceName;
      // 未改过的（仍等于码本身）用默认中文名，改过的以管理页编辑为准
      nameByCode.set(
        e.resourceCode,
        stored && stored !== e.resourceCode ? stored : CODE_NAMES[e.resourceCode] ?? stored,
      );
    });
    return nameByCode;
  }

  // 所有接口权限码，按 domain（冒号前段）分组；name 为中文显示名
  async getAllGroups(): Promise<ApiPermissionGroupVo[]> {
    const codes = this.permissionSync.getAllPermissionCodes();
    const nameByCode = await this.buildNameMap(codes);
    const groupMap = new Map<string, ApiPermissionItemVo[]>();
    codes.forEach((code) => {
      const domain = code.split(':')[0] || 'other';
      if (!groupMap.has(domain)) groupMap.set(domain, []);
      groupMap.get(domain)!.push({ code, name: nameByCode.get(code) ?? CODE_NAMES[code] ?? code });
    });
    return [...groupMap.entries()].map(([domain, permissions]) => ({
      domain,
      domainName: DOMAIN_NAMES[domain] ?? domain,
      permissions,
    }));
  }

  // 管理页数据：中文名 + 描述 + 被哪些角色授予
  async getManageGroups(): Promise<ApiPermissionManageGroupVo[]> {
    const codes = this.permissionSync.getAllPermissionCodes();
    const nameByCode = await this.buildNameMap(codes);

    // 角色接口权限绑定 → code → 角色列表
    const binds = await this.apiPermRepo.find();
    const roleIds = [...new Set(binds.map((b) => b.roleId))];
    let roleMap = new Map<string, { id: string; roleName: string }>();
    if (roleIds.length > 0) {
      const roles = await this.roleRepo.find({ where: { id: In(roleIds) }, select: ['id', 'roleName'] });
      roleMap = new Map(roles.map((r) => [r.id, { id: r.id, roleName: r.roleName }]));
    }
    const rolesByCode = new Map<string, { id: string; roleName: string }[]>();
    binds.forEach((b) => {
      if (!rolesByCode.has(b.permissionCode)) rolesByCode.set(b.permissionCode, []);
      const role = roleMap.get(b.roleId);
      if (role) rolesByCode.get(b.permissionCode)!.push(role);
    });

    // 描述存于 ELEMENT 资源的 extend.description
    const descByCode = new Map<string, string>();
    if (codes.length > 0) {
      const elements = await this.resourceRepo.find({
        where: { type: 'ELEMENT' as const, resourceCode: In(codes) },
        select: ['resourceCode', 'extend'],
      });
      elements.forEach((e) => {
        if (e.resourceCode && e.extend?.description) descByCode.set(e.resourceCode, String(e.extend.description));
      });
    }

    const groupMap = new Map<string, ApiPermissionManageItemVo[]>();
    codes.forEach((code) => {
      const domain = code.split(':')[0] || 'other';
      if (!groupMap.has(domain)) groupMap.set(domain, []);
      groupMap.get(domain)!.push({
        code,
        name: nameByCode.get(code) ?? CODE_NAMES[code] ?? code,
        description: descByCode.get(code),
        roles: rolesByCode.get(code) ?? [],
      });
    });
    return [...groupMap.entries()].map(([domain, permissions]) => ({
      domain,
      domainName: DOMAIN_NAMES[domain] ?? domain,
      permissions,
    }));
  }

  // 编辑权限码的中文名 / 描述（存到对应 ELEMENT 资源，供角色授权与管理页展示）
  async updateCode(code: string, data: { name?: string; description?: string }, operatorId?: string): Promise<void> {
    const validCodes = new Set(this.permissionSync.getAllPermissionCodes());
    if (!validCodes.has(code)) {
      throw new BadRequestException(`非法的接口权限码: ${code}`);
    }

    let element = await this.resourceRepo.findOne({ where: { resourceCode: code, type: 'ELEMENT' } });
    if (!element) {
      element = new Resource();
      element.id = 'perm_' + code.replace(/[^a-zA-Z0-9_]/g, '_');
      element.pid = null;
      element.resourceCode = code;
      element.resourceName = data.name ?? CODE_NAMES[code] ?? code;
      element.resourcePath = undefined;
      element.type = 'ELEMENT';
      element.resourceType = ['PC'];
      element.system = 'system';
      element.icon = undefined;
      element.sort = 2000;
      element.enabled = 'Y';
    }

    if (data.name !== undefined) {
      const trimmed = data.name.trim();
      if (!trimmed) throw new BadRequestException('显示名称不能为空');
      element.resourceName = trimmed;
    }
    if (data.description !== undefined) {
      element.extend = { ...(element.extend || {}), description: data.description.trim() || undefined };
    }
    element.updateTime = getTimeInt();
    await this.resourceRepo.save(element);
    void operatorId;
  }

  // 角色已绑定的接口权限码
  async getRoleCodes(roleId: string): Promise<string[]> {
    const rows = await this.apiPermRepo.find({ where: { roleId } });
    return rows.map((r) => r.permissionCode);
  }

  // 保存角色的接口权限码（全量覆盖）
  async saveRoleCodes(
    roleId: string,
    codes: string[],
    operatorId?: string,
  ): Promise<void> {
    const uniqueCodes = [...new Set(codes || [])];

    // 校验权限码合法（必须是后端 @RequirePermission 声明的码）
    const validCodes = new Set(this.permissionSync.getAllPermissionCodes());
    const invalid = uniqueCodes.filter((code) => !validCodes.has(code));
    if (invalid.length > 0) {
      throw new BadRequestException(`非法的接口权限码: ${invalid.join(', ')}`);
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RoleApiPermission, { roleId });
      if (uniqueCodes.length > 0) {
        await manager.save(
          uniqueCodes.map((code) =>
            manager.create(RoleApiPermission, {
              roleId,
              permissionCode: code,
              createUser: operatorId,
              createTime: getTimeInt(),
            }),
          ),
        );
      }
    });

    // 授权变更，清除该角色下所有用户的权限缓存
    await this.permissionCache.clearPermissionsByRoleId(roleId);
  }
}
