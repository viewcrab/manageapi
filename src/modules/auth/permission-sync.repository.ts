// permission-sync.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Resource } from '@app/modules/resource/entities/resource.entity';

/**
 * 接口权限码同步仓储层：封装 Resource 的查询/写入 + role_api_permission 建表。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class PermissionSyncRepository {
  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
    private readonly dataSource: DataSource,
  ) {}

  /** 系统级 MENU/PAGE 资源（建立父节点索引用） */
  findParentResources(): Promise<Resource[]> {
    return this.resourceRepo.find({
      where: { system: 'system', type: In(['MENU', 'PAGE']) },
    });
  }

  /** 按 resourceCode + ELEMENT 查已存在的权限资源 */
  findElementByCode(code: string): Promise<Resource | null> {
    return this.resourceRepo.findOne({
      where: { resourceCode: code, type: 'ELEMENT' },
    });
  }

  /** 按 resourceCode + system 查资源（兜底聚合菜单定位用） */
  findByCodeAndSystem(code: string, system: string): Promise<Resource | null> {
    return this.resourceRepo.findOne({
      where: { resourceCode: code, system },
    });
  }

  /** 按多个 resourceCode 批量查 ELEMENT（回填中文名用） */
  findElementsByCodes(codes: string[]): Promise<Resource[]> {
    if (codes.length === 0) return Promise.resolve([]);
    return this.resourceRepo.find({
      where: codes.map((code) => ({
        resourceCode: code,
        type: 'ELEMENT' as const,
      })),
    });
  }

  existsById(id: string): Promise<boolean> {
    return this.resourceRepo.exist({ where: { id } });
  }

  save(resource: Resource): Promise<Resource> {
    return this.resourceRepo.save(resource);
  }

  /** 确保 role_api_permission 表存在（synchronize: false，需手动建表） */
  ensureRoleApiPermissionTable(): Promise<void> {
    return this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS role_api_permission (
        role_id VARCHAR(64) NOT NULL COMMENT '角色ID',
        permission_code VARCHAR(100) NOT NULL COMMENT '接口权限码（与 @RequirePermission 一致）',
        create_time INT UNSIGNED NULL COMMENT '授权时间',
        create_user VARCHAR(100) NULL COMMENT '授权人ID',
        PRIMARY KEY (role_id, permission_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色接口权限绑定（独立于菜单资源授权）'
    `);
  }
}
