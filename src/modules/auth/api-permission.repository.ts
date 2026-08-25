// api-permission.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, DeepPartial } from 'typeorm';
import { RoleApiPermission } from './entities/role-api-permission.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { Role } from './entities/role.entity';
import { getTimeInt } from '@app/utils';

/**
 * 接口权限仓储层：封装 RoleApiPermission / Resource(ELEMENT) / Role 的数据访问与事务。
 * Service 只依赖本类 + 缓存/同步服务，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class ApiPermissionRepository {
  constructor(
    @InjectRepository(RoleApiPermission)
    private readonly apiPermRepo: Repository<RoleApiPermission>,
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dataSource: DataSource,
  ) {}

  /** 按 resourceCode + ELEMENT 类型查显示名（select 投影） */
  findElementNames(codes: string[]): Promise<Resource[]> {
    if (codes.length === 0) return Promise.resolve([]);
    return this.resourceRepo.find({
      where: { type: 'ELEMENT' as const, resourceCode: In(codes) },
      select: ['resourceCode', 'resourceName'],
    });
  }

  /** 按 resourceCode + ELEMENT 类型查描述（extend） */
  findElementExtends(codes: string[]): Promise<Resource[]> {
    if (codes.length === 0) return Promise.resolve([]);
    return this.resourceRepo.find({
      where: { type: 'ELEMENT' as const, resourceCode: In(codes) },
      select: ['resourceCode', 'extend'],
    });
  }

  /** 按 resourceCode + ELEMENT 查单个资源 */
  findElementByCode(code: string): Promise<Resource | null> {
    return this.resourceRepo.findOne({
      where: { resourceCode: code, type: 'ELEMENT' },
    });
  }

  createResource(partial: DeepPartial<Resource>): Resource {
    return this.resourceRepo.create(partial);
  }

  saveResource(resource: Resource): Promise<Resource> {
    return this.resourceRepo.save(resource);
  }

  /** 全部角色接口权限绑定 */
  findAllApiPerms(): Promise<RoleApiPermission[]> {
    return this.apiPermRepo.find();
  }

  /** 按角色 ID 查询其接口权限码 */
  findApiPermsByRoleId(roleId: string): Promise<RoleApiPermission[]> {
    return this.apiPermRepo.find({ where: { roleId } });
  }

  /** 角色基础信息（select 投影） */
  findRolesByIds(ids: string[]): Promise<Role[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.roleRepo.find({
      where: { id: In(ids) },
      select: ['id', 'roleName'],
    });
  }

  /** 全量覆盖角色的接口权限码（事务）：先删后插 */
  async saveRoleCodesTx(
    roleId: string,
    codes: string[],
    operatorId?: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RoleApiPermission, { roleId });
      if (codes.length > 0) {
        await manager.save(
          codes.map((permissionCode) =>
            manager.create(RoleApiPermission, {
              roleId,
              permissionCode,
              createUser: operatorId,
              createTime: getTimeInt(),
            }),
          ),
        );
      }
    });
  }
}
