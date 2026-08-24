// src/modules/auth/permission-sync.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { REQUIRE_PERMISSION_KEY } from '@app/common/decorators/require-permission.decorator';
import { CODE_NAMES } from './api-permission.constants';

// 权限码 → 父节点定位器。match 为权限码前缀（含冒号，长前缀在前以避免 resource 误匹配 resource-module）。
// 父节点按声明顺序逐个尝试定位（resource_path → resource_code → resource_name）。
interface ParentLocator {
  match: string[];
  path?: string;
  code?: string;
  name?: string;
}

const PARENT_LOCATORS: ParentLocator[] = [
  { match: ['resource-module:'], path: '/resource-module' },
  { match: ['user:'], path: '/auth/user' },
  { match: ['role:'], path: '/auth/role' },
  { match: ['resource:'], path: '/menu' },
  { match: ['architecture:'], path: '/architecture' },
  { match: ['billing:'], path: '/billing' },
  { match: ['audit:'], path: '/audit' },
  { match: ['quickCode:'], path: '/quick/code' },
  { match: ['app:'], path: '/app' },
  { match: ['blog:'], path: '/blog/article' },
  { match: ['category:'], name: '系统管理' },
];

// 兜底父节点名称（无专属页面、又没匹配到定位器时挂「系统管理」，避免丢失）
const FALLBACK_PARENT_NAME = '系统管理';
// 连兜底节点都不存在时，自动创建聚合 MENU 的名称
const FALLBACK_MENU_NAME = '接口权限';
const FALLBACK_MENU_CODE = 'apiPermission';

/**
 * 接口权限码自动同步。
 * 启动时扫描所有 controller 上 @RequirePermission 声明的权限码，
 * 缺什么补什么：为每个权限码在 resource 表创建 ELEMENT 资源（挂在对应 PAGE 下），
 * 幂等（已存在则跳过），不删除、不移动已有资源。
 *
 * 目的：开发只需在接口上加一行 @RequirePermission('xxx:yyy')，
 * 重启后端后该权限码自动出现在「角色授权」页，可直接勾选分配给角色，无需手工去菜单管理建资源。
 */
@Injectable()
export class PermissionSyncService implements OnModuleInit {
  private readonly logger = new Logger(PermissionSyncService.name);

  // 启动时扫描到的全部接口权限码（供「接口权限」模块查询使用）
  private permissionCodes: string[] = [];

  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
    private readonly discovery: DiscoveryService,
    private readonly dataSource: DataSource,
  ) {}

  // 返回全部接口权限码（@RequirePermission 声明的码）
  getAllPermissionCodes(): string[] {
    return [...this.permissionCodes];
  }

  async onModuleInit(): Promise<void> {
    try {
      const codes = this.scanRequirePermissionCodes();
      this.permissionCodes = codes;
      // 确保「角色接口权限」表存在（synchronize: false，需手动建表）
      await this.ensureRoleApiPermissionTable();
      if (codes.length === 0) {
        return;
      }
      const created = await this.syncElements(codes);
      this.logger.log(
        `接口权限码自动同步完成：扫描 ${codes.length} 个，新增 ${created} 个 ELEMENT 资源` +
          (created === 0 ? '（全部已存在）' : ''),
      );
    } catch (error) {
      // 同步失败不影响应用启动，只记录日志
      this.logger.error('接口权限码自动同步失败', error instanceof Error ? error.stack : error);
    }
  }

  // 扫描所有已注册 controller 上 @RequirePermission 的权限码（类级 + 方法级）
  private scanRequirePermissionCodes(): string[] {
    const codes = new Set<string>();
    const wrappers = this.discovery.getControllers();

    for (const wrapper of wrappers) {
      const { instance, metatype } = wrapper;
      if (!instance || typeof instance !== 'object') continue;

      // 类级元数据（如 @RequirePermission('blog:admin') 标注在整个 controller 上）
      if (metatype) {
        const classMeta = Reflect.getMetadata(REQUIRE_PERMISSION_KEY, metatype);
        if (Array.isArray(classMeta)) {
          classMeta.forEach((c) => codes.add(c));
        }
      }

      // 方法级元数据（沿原型链遍历，兼容 controller 继承基类方法）
      const methodNames = new Set<string>();
      let proto = Object.getPrototypeOf(instance);
      while (proto && proto !== Object.prototype) {
        Object.getOwnPropertyNames(proto).forEach((m) => methodNames.add(m));
        proto = Object.getPrototypeOf(proto);
      }
      for (const method of methodNames) {
        if (method === 'constructor') continue;
        const fn = (instance as Record<string, unknown>)[method];
        if (typeof fn !== 'function') continue;
        const meta = Reflect.getMetadata(REQUIRE_PERMISSION_KEY, fn);
        if (Array.isArray(meta)) {
          meta.forEach((c) => codes.add(c));
        }
      }
    }

    return [...codes];
  }

  // 为每个缺失的权限码创建 ELEMENT 资源（幂等）
  private async syncElements(codes: string[]): Promise<number> {
    // 一次性加载 system 系统的 MENU/PAGE，建立父节点索引
    const parents = await this.resourceRepo.find({
      where: { system: 'system', type: In(['MENU', 'PAGE']) },
    });
    const byPath = new Map<string, Resource>();
    const byCode = new Map<string, Resource>();
    const byName = new Map<string, Resource>();
    parents.forEach((r) => {
      if (r.resourcePath) byPath.set(r.resourcePath, r);
      if (r.resourceCode) byCode.set(r.resourceCode, r);
      if (r.resourceName) byName.set(r.resourceName, r);
    });

    const fallbackParent = await this.ensureFallbackParent(byName);

    let created = 0;
    const now = Math.floor(Date.now() / 1000);

    for (const code of codes) {
      const existing = await this.resourceRepo.findOne({
        where: { resourceCode: code, type: 'ELEMENT' },
      });
      if (existing) continue;

      const parent = this.resolveParent(code, byPath, byCode, byName) ?? fallbackParent;
      if (!parent) {
        this.logger.warn(`权限码 ${code} 找不到挂载父节点，已跳过`);
        continue;
      }

      const id = 'perm_' + code.replace(/[^a-zA-Z0-9_]/g, '_');
      if (await this.resourceRepo.exist({ where: { id } })) {
        this.logger.warn(`权限码 ${code} 的资源 ID ${id} 已被占用，已跳过`);
        continue;
      }

      const element = new Resource();
      element.id = id;
      element.pid = parent.id;
      element.resourceName = CODE_NAMES[code] ?? code;
      element.resourceCode = code;
      element.resourcePath = undefined;
      element.type = 'ELEMENT';
      element.resourceType = ['PC'];
      element.system = 'system';
      element.icon = undefined;
      element.sort = 2000;
      element.createTime = now;
      element.updateTime = now;
      element.enabled = 'Y';
      await this.resourceRepo.save(element);
      created++;
      this.logger.log(`✓ 自动同步接口权限码 ${code} -> ${id}（挂在「${parent.resourceName}」下）`);
    }

    // 回填中文名：已存在但 resource_name 仍等于码本身的（说明没被管理页改过），
    // 用默认中文名补齐；用户手动改过的名称不会被覆盖。
    let backfilled = 0;
    const existTargets = await this.resourceRepo.find({
      where: codes.map((code) => ({ resourceCode: code, type: 'ELEMENT' as const })),
    });
    for (const e of existTargets) {
      const chineseName = e.resourceCode ? CODE_NAMES[e.resourceCode] : undefined;
      if (chineseName && e.resourceName === e.resourceCode) {
        e.resourceName = chineseName;
        e.updateTime = now;
        await this.resourceRepo.save(e);
        backfilled++;
      }
    }
    if (backfilled > 0) {
      this.logger.log(`已回填 ${backfilled} 个权限码的中文显示名`);
    }

    return created;
  }

  private resolveParent(
    code: string,
    byPath: Map<string, Resource>,
    byCode: Map<string, Resource>,
    byName: Map<string, Resource>,
  ): Resource | null {
    for (const loc of PARENT_LOCATORS) {
      if (!loc.match.some((prefix) => code.startsWith(prefix))) continue;
      if (loc.path) return byPath.get(loc.path) ?? null;
      if (loc.code) return byCode.get(loc.code) ?? null;
      if (loc.name) return byName.get(loc.name) ?? null;
    }
    return null;
  }

  // 兜底父节点：优先「系统管理」，不存在则自动创建聚合 MENU
  private async ensureFallbackParent(byName: Map<string, Resource>): Promise<Resource | null> {
    const sysMenu = byName.get(FALLBACK_PARENT_NAME);
    if (sysMenu) return sysMenu;

    const existing = await this.resourceRepo.findOne({
      where: { resourceCode: FALLBACK_MENU_CODE, system: 'system' },
    });
    if (existing) return existing;

    const now = Math.floor(Date.now() / 1000);
    const menu = new Resource();
    menu.id = FALLBACK_MENU_CODE;
    menu.pid = null;
    menu.resourceName = FALLBACK_MENU_NAME;
    menu.resourceCode = FALLBACK_MENU_CODE;
    menu.resourcePath = undefined;
    menu.type = 'MENU';
    menu.resourceType = ['PC'];
    menu.system = 'system';
    menu.icon = undefined;
    menu.sort = 999;
    menu.createTime = now;
    menu.updateTime = now;
    menu.enabled = 'Y';
    const created = await this.resourceRepo.save(menu);
    this.logger.log(`已自动创建聚合菜单「${FALLBACK_MENU_NAME}」用于承载无法归类的接口权限码`);
    return created;
  }

  // 确保 role_api_permission 表存在（项目 synchronize: false，TypeORM 不会自动建表）
  private async ensureRoleApiPermissionTable(): Promise<void> {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS role_api_permission (
        role_id VARCHAR(64) NOT NULL COMMENT '角色ID',
        permission_code VARCHAR(100) NOT NULL COMMENT '接口权限码（与 @RequirePermission 一致）',
        create_time INT UNSIGNED NULL COMMENT '授权时间',
        create_user VARCHAR(100) NULL COMMENT '授权人ID',
        PRIMARY KEY (role_id, permission_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色接口权限绑定（独立于菜单资源授权）'
    `);
    this.logger.log('已确保 role_api_permission 表存在');
  }
}
