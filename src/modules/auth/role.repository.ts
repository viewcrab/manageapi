// role.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, DeepPartial } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { Role } from './entities/role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { UserRole } from './entities/user-role.entity';
import { User } from '@app/entities/user.entity';
import { RoleListQueryDto, QueryRoleUsersDto } from './dto/auth.dto';

/**
 * 角色仓储层：封装 Role / RoleResource / Resource / UserRole 的数据访问与跨表事务。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class RoleRepository {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(RoleResource)
    private readonly roleResourceRepo: Repository<RoleResource>,
    @InjectRepository(Resource)
    private readonly resourceRepo: Repository<Resource>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    private readonly dataSource: DataSource,
  ) {}

  // ============================================================
  // 角色
  // ============================================================

  /** 构造未持久化的 Role 实例 */
  createRole(partial: DeepPartial<Role>): Role {
    return this.roleRepo.create(partial);
  }

  saveRole(role: Role): Promise<Role> {
    return this.roleRepo.save(role);
  }

  findRoleById(id: string): Promise<Role | null> {
    return this.roleRepo.findOneBy({ id });
  }

  deleteRole(id: string) {
    return this.roleRepo.delete(id);
  }

  /** 角色列表：分页 + roleName/system 过滤 + 创建人/更新人姓名（raw 投影） */
  async findRoleList(
    query: RoleListQueryDto,
  ): Promise<{ list: Record<string, any>[]; total: number }> {
    const { roleName, system, page = 1, pageSize = 10 } = query;
    const skip = (page - 1) * pageSize;

    let qb = this.roleRepo
      .createQueryBuilder('r')
      .leftJoin(User, 'createUser', 'createUser.id = r.createUser')
      .leftJoin(User, 'updateUser', 'updateUser.id = r.updateUser')
      .addSelect('r.id', 'id')
      .addSelect('r.role_name', 'roleName')
      .addSelect('r.system', 'system')
      .addSelect('r.role_type', 'roleType')
      .addSelect('r.description', 'description')
      .addSelect('r.create_time', 'createTime')
      .addSelect('r.create_user', 'createUser')
      .addSelect('r.update_time', 'updateTime')
      .addSelect('r.update_user', 'updateUser')
      .addSelect('r.enabled', 'enabled')
      .addSelect('createUser.name', 'createUserName')
      .addSelect('createUser.name', 'updateUserName')
      .where('r.enabled = :enabled', { enabled: 'Y' });
    if (roleName) {
      qb = qb.andWhere('r.role_name LIKE :roleName', {
        roleName: `%${roleName}%`,
      });
    }
    if (system) {
      qb = qb.andWhere('r.system = :system', { system });
    }

    const total = await qb.orderBy('r.createTime', 'DESC').getCount();
    const list = await qb
      .orderBy('r.createTime', 'DESC')
      .offset(skip)
      .limit(pageSize)
      .getRawMany();

    return { list, total };
  }

  // ============================================================
  // 角色 ↔ 资源授权
  // ============================================================

  /** 按 roleId 查询授权记录（单条，兼容原 findOneBy 语义） */
  findRoleResourceByRoleId(roleId: string): Promise<RoleResource | null> {
    return this.roleResourceRepo.findOneBy({ roleId });
  }

  createRoleResource(partial: DeepPartial<RoleResource>): RoleResource {
    return this.roleResourceRepo.create(partial);
  }

  saveRoleResource(rr: RoleResource): Promise<RoleResource> {
    return this.roleResourceRepo.save(rr);
  }

  /** 删除角色全部资源授权 */
  deleteRoleResources(roleId: string) {
    return this.roleResourceRepo.delete({ roleId });
  }

  /** 全量覆盖授权（事务）：先删后插 */
  async assignResourcesTx(
    roleId: string,
    operator: string,
    resourceIds: string[],
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RoleResource, { roleId });
      if (resourceIds.length > 0) {
        const items = resourceIds.map((resourceId) =>
          manager.create(RoleResource, {
            id: nanoid(16),
            roleId,
            resourceId,
            createUser: operator,
            createTime: getTimeInt(),
          }),
        );
        await manager.save(items);
      }
    });
  }

  // ============================================================
  // 资源
  // ============================================================

  findResourcesByIds(ids: string[]): Promise<Resource[]> {
    return this.resourceRepo.findByIds(ids);
  }

  /** 角色菜单树资源：按 ID + system + enabled 过滤（可选 terminal） */
  async findRoleMenuResources(
    ids: string[],
    system: string,
    terminal?: string,
  ): Promise<Resource[]> {
    let qb = this.resourceRepo
      .createQueryBuilder('r')
      .where('r.id IN (:...ids)', { ids })
      .andWhere('r.system = :system', { system: system })
      .andWhere('r.enabled = "Y"');
    if (terminal) {
      qb = qb.andWhere(`:terminal = ANY(r.resourceType)`, { terminal });
    }
    return qb.getMany();
  }

  // ============================================================
  // 角色 ↔ 用户
  // ============================================================

  /** 角色是否已被用户绑定（原生检查 user_role 表） */
  async isRoleUsedByUser(roleId: string): Promise<boolean> {
    const row = await this.dataSource
      .createQueryBuilder()
      .select('1')
      .from('user_role', 'ur')
      .where('ur.role_id = :id', { id: roleId })
      .getRawOne();
    return !!row;
  }

  findUserRolesByRoleId(roleId: string): Promise<UserRole[]> {
    return this.userRoleRepo.find({ where: { roleId } });
  }

  saveUserRoles(userRoles: UserRole[]): Promise<UserRole[]> {
    return this.userRoleRepo.save(userRoles);
  }

  /** 移除用户角色绑定 */
  removeUserRole(roleId: string, userId: string) {
    return this.userRoleRepo.delete({ roleId, userId });
  }

  /** 角色下用户分页（raw：user 内联 user_role） */
  async findRoleUsers(query: QueryRoleUsersDto) {
    const { roleId, name, userCode, mobile, page = 1, pageSize = 10 } = query;
    const skip = (page - 1) * pageSize;

    const qb = this.dataSource
      .createQueryBuilder()
      .select([
        'u.id',
        'u.user_code',
        'u.name',
        'u.mobile',
        'u.enabled',
        'u.create_time',
      ])
      .from('user', 'u')
      .innerJoin('user_role', 'ur', 'ur.user_id = u.id')
      .where('ur.role_id = :roleId', { roleId })
      .andWhere('u.enabled = :enabled', { enabled: 'Y' });

    if (name) {
      qb.andWhere('u.name LIKE :name', { name: `%${name}%` });
    }
    if (userCode) {
      qb.andWhere('u.user_code LIKE :userCode', { userCode: `%${userCode}%` });
    }
    if (mobile) {
      qb.andWhere('u.mobile LIKE :mobile', { mobile: `%${mobile}%` });
    }

    const total = await qb.getCount();
    const users = await qb
      .orderBy('ur.create_time', 'DESC')
      .offset(skip)
      .limit(pageSize)
      .getRawMany();

    return { list: users, total };
  }
}
