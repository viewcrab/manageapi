// role.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { RoleResource } from './entities/role-resource.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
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
import { RoleRepository } from './role.repository';

@Injectable()
export class RoleService {
  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 RoleRepository，快码缓存仍在 Service
    private readonly roleRepository: RoleRepository,
    private readonly permissionCacheService: PermissionCacheService,
  ) {}

  // 创建角色
  async create(dto: CreateRoleDto, userId: string): Promise<RoleDetailVo> {
    const { roleName, system, roleType, description } = dto;
    const role = this.roleRepository.createRole({
      id: nanoid(16),
      roleName,
      system,
      roleType,
      description,
      createUser: userId,
      createTime: getTimeInt(),
      enabled: 'Y',
    });

    const saved = await this.roleRepository.saveRole(role);
    return plainToInstance(RoleDetailVo, {
      ...saved,
      resourceIds: [],
    });
  }

  // 更新角色
  async update(id: string, dto: UpdateRoleDto): Promise<RoleDetailVo> {
    const role = await this.roleRepository.findRoleById(id);
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    const { updateUser, ...updateData } = dto;
    Object.assign(role, updateData);
    role.updateTime = getTimeInt();
    role.updateUser = updateUser;

    const saved = await this.roleRepository.saveRole(role);

    // 获取当前授权资源
    const resourceIds = await this.getResourceIdsByRole(id);
    return plainToInstance(RoleDetailVo, {
      ...saved,
      resourceIds,
    });
  }

  // 删除角色（需检查是否被用户使用）
  async remove(id: string): Promise<void> {
    const role = await this.roleRepository.findRoleById(id);
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 检查是否被用户绑定（原生查 user_role 表）
    const userRoleExists = await this.roleRepository.isRoleUsedByUser(id);
    if (userRoleExists) {
      throw new BadRequestException('该角色已被用户使用，无法删除');
    }

    await this.roleRepository.deleteRole(id);
    // 同时清理权限绑定
    await this.roleRepository.deleteRoleResources(id);
  }

  // 分配资源权限（全量覆盖）
  async assignResources(id: string, dto: AssignResourcesDto): Promise<void> {
    const { resourceIds, operator } = dto;

    // 校验角色是否存在
    const role = await this.roleRepository.findRoleById(id);
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 校验所有资源是否存在且属于同一 system
    if (resourceIds.length > 0) {
      const resources =
        await this.roleRepository.findResourcesByIds(resourceIds);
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

    // 全量覆盖：先删后插（事务）
    await this.roleRepository.assignResourcesTx(id, operator, resourceIds);
  }

  // 获取角色详情
  async findOne(id: string): Promise<RoleDetailVo> {
    const role = await this.roleRepository.findRoleById(id);
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    const resourceIds = await this.getResourceIdsByRole(id);
    return plainToInstance(RoleDetailVo, {
      ...role,
      resourceIds,
    });
  }

  // 获取角色的菜单树（带权限过滤）
  async getMenuTree(id: string, terminal?: string): Promise<ResourceTreeVo[]> {
    const role = await this.roleRepository.findRoleById(id);
    if (!role) throw new NotFoundException(`角色  $ {id} 不存在`);

    // 查询该角色拥有的所有资源
    const roleResources =
      await this.roleRepository.findRoleResourceByRoleId(id);
    if (!roleResources) throw new NotFoundException(`角色  $ {id} 不存在`);

    const resourceIds = [
      ...roleResources.resourceIds,
      ...roleResources.elementIds,
    ];

    if (resourceIds.length === 0) return [];

    // 查询这些资源的完整信息（按 system + terminal 过滤）
    const resources = await this.roleRepository.findRoleMenuResources(
      resourceIds,
      role.system,
      terminal,
    );
    return this.buildTree(resources);
  }

  // --- 工具方法 ---
  private async getResourceIdsByRole(
    roleId: string,
  ): Promise<RoleResource | null> {
    return await this.roleRepository.findRoleResourceByRoleId(roleId);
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
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.roleRepository.findRoleList(query);

    return {
      list: plainToInstance(RoleListVo, list),
      total,
      page,
      pageSize,
    };
  }

  // 根据 roleId 查找授权信息
  async findByRoleId(roleId: string): Promise<RoleResource | null> {
    return this.roleRepository.findRoleResourceByRoleId(roleId);
  }

  // 更新或创建角色资源授权
  async upsertByRoleId(val: UpdateRoleResoureDto): Promise<RoleResource> {
    const existing = await this.findByRoleId(val.roleId);

    let result: RoleResource;
    if (existing) {
      // 更新
      existing.resourceIds = val.resourceIds;
      existing.elementIds = val.elementIds;
      result = await this.roleRepository.saveRoleResource(existing);
    } else {
      // 创建
      const newRecord = this.roleRepository.createRoleResource({
        roleId: val.roleId,
        resourceIds: val.resourceIds,
        elementIds: val.elementIds,
      });
      result = await this.roleRepository.saveRoleResource(newRecord);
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
    const role = await this.roleRepository.findRoleById(roleId);
    if (!role) {
      throw new NotFoundException(`角色 ${roleId} 不存在`);
    }

    // 获取已存在的用户角色关联，避免重复添加
    const existingUserRoles =
      await this.roleRepository.findUserRolesByRoleId(roleId);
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

    await this.roleRepository.saveUserRoles(userRoles);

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
    const { page = 1, pageSize = 10 } = query;
    const { list: users, total } =
      await this.roleRepository.findRoleUsers(query);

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
    const role = await this.roleRepository.findRoleById(roleId);
    if (!role) {
      throw new NotFoundException(`角色 ${roleId} 不存在`);
    }

    // 删除用户角色关联
    const result = await this.roleRepository.removeUserRole(roleId, userId);

    if (result.affected === 0) {
      return { success: false, message: '该用户未绑定此角色' };
    }

    // 清除该用户的权限缓存
    await this.permissionCacheService.clearUserPermissions(userId);

    return { success: true, message: '移除成功' };
  }
}
