// src/modules/auth/api-permission.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PermissionSyncService } from './permission-sync.service';
import { PermissionCacheService } from './permission-cache.service';
import { CODE_NAMES, DOMAIN_NAMES } from './api-permission.constants';
import { getTimeInt } from '@app/utils';
import { ApiPermissionRepository } from './api-permission.repository';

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
    // ✅ Repository 模式：数据访问下沉到 ApiPermissionRepository
    private readonly apiPermissionRepository: ApiPermissionRepository,
    private readonly permissionSync: PermissionSyncService,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  // 读取权限码在 resource 表里的显示名（用户可在管理页编辑；未编辑则用默认中文名）
  private async buildNameMap(codes: string[]): Promise<Map<string, string>> {
    const nameByCode = new Map<string, string>();
    if (codes.length === 0) return nameByCode;
    const elements = await this.apiPermissionRepository.findElementNames(codes);
    elements.forEach((e) => {
      if (!e.resourceCode) return;
      const stored = e.resourceName;
      // 未改过的（仍等于码本身）用默认中文名，改过的以管理页编辑为准
      nameByCode.set(
        e.resourceCode,
        stored && stored !== e.resourceCode
          ? stored
          : (CODE_NAMES[e.resourceCode] ?? stored),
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
      groupMap
        .get(domain)!
        .push({ code, name: nameByCode.get(code) ?? CODE_NAMES[code] ?? code });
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
    const binds = await this.apiPermissionRepository.findAllApiPerms();
    const roleIds = [...new Set(binds.map((b) => b.roleId))];
    let roleMap = new Map<string, { id: string; roleName: string }>();
    if (roleIds.length > 0) {
      const roles = await this.apiPermissionRepository.findRolesByIds(roleIds);
      roleMap = new Map(
        roles.map((r) => [r.id, { id: r.id, roleName: r.roleName }]),
      );
    }
    const rolesByCode = new Map<string, { id: string; roleName: string }[]>();
    binds.forEach((b) => {
      if (!rolesByCode.has(b.permissionCode))
        rolesByCode.set(b.permissionCode, []);
      const role = roleMap.get(b.roleId);
      if (role) rolesByCode.get(b.permissionCode)!.push(role);
    });

    // 描述存于 ELEMENT 资源的 extend.description
    const descByCode = new Map<string, string>();
    if (codes.length > 0) {
      const elements =
        await this.apiPermissionRepository.findElementExtends(codes);
      elements.forEach((e) => {
        if (e.resourceCode && e.extend?.description)
          descByCode.set(e.resourceCode, String(e.extend.description));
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
  async updateCode(
    code: string,
    data: { name?: string; description?: string },
    operatorId?: string,
  ): Promise<void> {
    const validCodes = new Set(this.permissionSync.getAllPermissionCodes());
    if (!validCodes.has(code)) {
      throw new BadRequestException(`非法的接口权限码: ${code}`);
    }

    let element = await this.apiPermissionRepository.findElementByCode(code);
    if (!element) {
      element = this.apiPermissionRepository.createResource({
        id: 'perm_' + code.replace(/[^a-zA-Z0-9_]/g, '_'),
        pid: null,
        resourceCode: code,
        resourceName: data.name ?? CODE_NAMES[code] ?? code,
        resourcePath: undefined,
        type: 'ELEMENT',
        resourceType: ['PC'],
        system: 'system',
        icon: undefined,
        sort: 2000,
        enabled: 'Y',
      });
    }

    if (data.name !== undefined) {
      const trimmed = data.name.trim();
      if (!trimmed) throw new BadRequestException('显示名称不能为空');
      element.resourceName = trimmed;
    }
    if (data.description !== undefined) {
      element.extend = {
        ...(element.extend || {}),
        description: data.description.trim() || undefined,
      };
    }
    element.updateTime = getTimeInt();
    await this.apiPermissionRepository.saveResource(element);
    void operatorId;
  }

  // 角色已绑定的接口权限码
  async getRoleCodes(roleId: string): Promise<string[]> {
    const rows =
      await this.apiPermissionRepository.findApiPermsByRoleId(roleId);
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

    // 全量覆盖（事务），由仓储层执行
    await this.apiPermissionRepository.saveRoleCodesTx(
      roleId,
      uniqueCodes,
      operatorId,
    );

    // 授权变更，清除该角色下所有用户的权限缓存
    await this.permissionCache.clearPermissionsByRoleId(roleId);
  }
}
