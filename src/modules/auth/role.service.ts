// services/role.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { Role } from './entities/role.entity';
import { RoleResource } from './entities/role-resource.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { User } from '@app/entities/user.entity';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignResourcesDto,
  RoleListQueryDto,
  UpdateRoleResoureDto,
  AssignUsersToRoleDto,
  QueryRoleUsersDto,
} from './dto/auth.dto';
import { UserRole } from './entities/user-role.entity';
import { RoleDetailVo, RoleListVo } from './vo/auth.vo';
import { ResourceTreeVo } from '@app/modules/resource/vo/resource.vo';
import { plainToInstance } from 'class-transformer';
import { PermissionCacheService } from './permission-cache.service';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
    @InjectRepository(RoleResource)
    private roleResourceRepo: Repository<RoleResource>,
    @InjectRepository(Resource)
    private resourceRepo: Repository<Resource>,
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,
    private dataSource: DataSource,
    private permissionCacheService: PermissionCacheService,
  ) {}

  // 创建角色
  async create(dto: CreateRoleDto, userId: string): Promise<RoleDetailVo> {
    const { roleName, system, roleType, description } = dto;
    const role = this.roleRepo.create({
      id: nanoid(16),
      roleName,
      system,
      roleType,
      description,
      createUser: userId,
      createTime: getTimeInt(),
      enabled: 'Y',
    });

    const saved = await this.roleRepo.save(role);
    return plainToInstance(RoleDetailVo, {
      ...saved,
      resourceIds: [],
    });
  }

  // 更新角色
  async update(id: string, dto: UpdateRoleDto): Promise<RoleDetailVo> {
    const role = await this.roleRepo.findOneBy({ id });
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    const { updateUser, ...updateData } = dto;
    Object.assign(role, updateData);
    role.updateTime = getTimeInt();
    role.updateUser = updateUser;

    const saved = await this.roleRepo.save(role);

    // 获取当前授权资源
    const resourceIds = await this.getResourceIdsByRole(id);
    return plainToInstance(RoleDetailVo, {
      ...saved,
      resourceIds,
    });
  }

  // 删除角色（需检查是否被用户使用）
  async remove(id: string): Promise<void> {
    const role = await this.roleRepo.findOneBy({ id });
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 检查是否被用户绑定（假设 user_role 表存在）
    const userRoleExists = await this.dataSource
      .createQueryBuilder()
      .select('1')
      .from('user_role', 'ur')
      .where('ur.role_id = :id', { id })
      .getRawOne();

    if (userRoleExists) {
      throw new BadRequestException('该角色已被用户使用，无法删除');
    }

    await this.roleRepo.delete(id);
    // 同时清理权限绑定
    await this.roleResourceRepo.delete({ roleId: id });
  }

  // 分配资源权限（全量覆盖）
  async assignResources(id: string, dto: AssignResourcesDto): Promise<void> {
    const { resourceIds, operator } = dto;

    // 校验角色是否存在
    const role = await this.roleRepo.findOneBy({ id });
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 校验所有资源是否存在且属于同一 system
    if (resourceIds.length > 0) {
      const resources = await this.resourceRepo.findByIds(resourceIds);
      if (resources.length !== resourceIds.length) {
        throw new BadRequestException('部分资源ID不存在');
      }
      for (const res of resources) {
        if (res.system !== role.system) {
          throw new BadRequestException(
            `资源  $ {res.id} 所属系统与角色不一致`,
          );
        }
      }
    }

    // 全量覆盖：先删后插（简单可靠）
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RoleResource, { roleId: id });
      if (resourceIds.length > 0) {
        const items = resourceIds.map((resourceId) =>
          manager.create(RoleResource, {
            id: nanoid(16),
            roleId: id,
            resourceId,
            createUser: operator,
            createTime: getTimeInt(),
          }),
        );
        await manager.save(items);
      }
    });
  }

  // 获取角色详情
  async findOne(id: string): Promise<RoleDetailVo> {
    const role = await this.roleRepo.findOneBy({ id });
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    const resourceIds = await this.getResourceIdsByRole(id);
    return plainToInstance(RoleDetailVo, {
      ...role,
      resourceIds,
    });
  }

  // 获取角色的菜单树（带权限过滤）
  async getMenuTree(id: string, terminal?: string): Promise<ResourceTreeVo[]> {
    const role = await this.roleRepo.findOneBy({ id });
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 查询该角色拥有的所有资源
    const roleResources = await this.roleResourceRepo.findOneBy({ roleId: id });
    if (!roleResources) throw new NotFoundException(`角色  $ {id} 不存在`);

    const resourceIds = [
      ...roleResources.resourceIds,
      ...roleResources.elementIds,
    ];

    if (resourceIds.length === 0) return [];

    // 查询这些资源的完整信息（按 system + terminal 过滤）
    let qb = this.resourceRepo
      .createQueryBuilder('r')
      .where('r.id IN (:...ids)', { ids: resourceIds })
      .andWhere('r.system = :system', { system: role.system })
      .andWhere('r.enabled = "Y"');

    if (terminal) {
      qb = qb.andWhere(`:terminal = ANY(r.resourceType)`, { terminal });
    }

    const resources = await qb.getMany();
    return this.buildTree(resources);
  }

  // --- 工具方法 ---
  private async getResourceIdsByRole(
    roleId: string,
  ): Promise<RoleResource | null> {
    return await this.roleResourceRepo.findOneBy({ roleId });
  }

  private buildTree(resources: Resource[]): ResourceTreeVo[] {
    const map = new Map<string, ResourceTreeVo>();
    const roots: ResourceTreeVo[] = [];

    for (const res of resources) {
      const vo = plainToInstance(ResourceTreeVo, res);
      vo.children = [];
      map.set(res.id, vo);
    }

    for (const res of resources) {
      const vo = map.get(res.id)!;
      if (res.pid && map.has(res.pid)) {
        map.get(res.pid)!.children.push(vo);
      } else {
        roots.push(vo);
      }
    }

    return roots;
  }

  async findAll(query: RoleListQueryDto) {
    const { roleName, system, page = 1, pageSize = 10 } = query; // 👈 解构 pageSize

    const skip = (page - 1) * pageSize; // 👈 使用 pageSize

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

    const roles = await qb
      .orderBy('r.createTime', 'DESC')
      .offset(skip) // 跳过 0 条（第 1 页）
      .limit(pageSize) // 取 10 条👈 这里用 pageSize
      .getRawMany();

    const list = plainToInstance(RoleListVo, roles);

    return {
      list,
      total,
      page,
      pageSize, // 👈 返回 pageSize
    };
  }

  // 根据 roleId 查找授权信息
  async findByRoleId(roleId: string): Promise<RoleResource | null> {
    return this.roleResourceRepo.findOne({ where: { roleId } });
  }

  // 更新或创建角色资源授权
  async upsertByRoleId(val: UpdateRoleResoureDto): Promise<RoleResource> {
    const existing = await this.findByRoleId(val.roleId);

    let result: RoleResource;
    if (existing) {
      // 更新
      existing.resourceIds = val.resourceIds;
      existing.elementIds = val.elementIds;
      result = await this.roleResourceRepo.save(existing);
    } else {
      // 创建
      const newRecord = this.roleResourceRepo.create({
        roleId: val.roleId,
        resourceIds: val.resourceIds,
        elementIds: val.elementIds,
      });
      result = await this.roleResourceRepo.save(newRecord);
    }

    // 清除该角色下所有用户的权限缓存
    await this.permissionCacheService.clearPermissionsByRoleId(val.roleId);

    return result;
  }

  // 批量添加用户到角色
  async assignUsersToRole(
    dto: AssignUsersToRoleDto,
    operatorId: string,
  ): Promise<{ success: boolean; message: string }> {
    const { roleId, userIds } = dto;

    // 检查角色是否存在
    const role = await this.roleRepo.findOneBy({ id: roleId });
    if (!role) {
      throw new NotFoundException(`角色 ${roleId} 不存在`);
    }

    // 获取已存在的用户角色关联，避免重复添加
    const existingUserRoles = await this.userRoleRepo.find({
      where: { roleId },
    });
    const existingUserIds = new Set(existingUserRoles.map((ur) => ur.userId));

    // 过滤出需要添加的用户
    const newUserIds = userIds.filter((userId) => !existingUserIds.has(userId));

    if (newUserIds.length === 0) {
      return { success: true, message: '所有用户已存在于该角色中' };
    }

    // 批量创建用户角色关联
    const userRoles = newUserIds.map((userId) => {
      const userRole = new UserRole();
      userRole.userId = userId;
      userRole.roleId = roleId;
      userRole.createUser = operatorId;
      return userRole;
    });

    await this.userRoleRepo.save(userRoles);

    // 清除新添加用户的权限缓存
    for (const userId of newUserIds) {
      await this.permissionCacheService.clearUserPermissions(userId);
    }

    return {
      success: true,
      message: `成功添加 ${newUserIds.length} 个用户到角色`,
    };
  }

  // 获取角色的用户列表
  async getRoleUsers(query: QueryRoleUsersDto) {
    const { roleId, name, userCode, mobile, page = 1, pageSize = 10 } = query;

    // 检查角色是否存在
    const role = await this.roleRepo.findOneBy({ id: roleId });
    if (!role) {
      throw new NotFoundException(`角色 ${roleId} 不存在`);
    }

    // 查询用户角色关联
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

    // 添加搜索条件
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

    console.log(users);

    interface RawUser {
      u_id: string;
      user_code: string;
      u_name: string;
      u_mobile: string;
      u_enabled: string;
      u_create_time: number;
    }

    const list = users.map((user: RawUser) => ({
      id: user.u_id,
      userCode: user.user_code,
      name: user.u_name,
      mobile: user.u_mobile,
      enabled: user.u_enabled,
      createTime: user.u_create_time,
    }));

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  // 从角色中移除用户
  async removeUserFromRole(
    roleId: string,
    userId: string,
  ): Promise<{ success: boolean; message: string }> {
    // 检查角色是否存在
    const role = await this.roleRepo.findOneBy({ id: roleId });
    if (!role) {
      throw new NotFoundException(`角色 ${roleId} 不存在`);
    }

    // 删除用户角色关联
    const result = await this.userRoleRepo.delete({ roleId, userId });

    if (result.affected === 0) {
      return { success: false, message: '该用户未绑定此角色' };
    }

    // 清除该用户的权限缓存
    await this.permissionCacheService.clearUserPermissions(userId);

    return { success: true, message: '移除成功' };
  }
}
