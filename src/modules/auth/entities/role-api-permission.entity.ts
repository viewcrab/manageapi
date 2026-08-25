// src/modules/auth/entities/role-api-permission.entity.ts
import { Entity, PrimaryColumn, Column } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { getTimeInt } from '@app/utils';

/**
 * 角色 ↔ 接口权限码 绑定（独立于「菜单资源授权」的一套接口权限）。
 * - role_resource 管菜单/页面/元素资源授权（按菜单树）
 * - role_api_permission 管接口权限码（@RequirePermission 声明，按接口）
 */
@Entity('role_api_permission')
export class RoleApiPermission {
  @ApiProperty({ example: 'role_xxx', description: '角色ID' })
  @PrimaryColumn({ name: 'role_id', length: 64 })
  roleId: string;

  @ApiProperty({
    example: 'role:create',
    description: '接口权限码（与 @RequirePermission 一致）',
  })
  @PrimaryColumn({ name: 'permission_code', length: 100 })
  permissionCode: string;

  @ApiProperty({ example: 171451751, description: '授权时间，时间戳(秒)' })
  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @ApiProperty({ example: 'userid', description: '授权人ID' })
  @Column({ nullable: true, length: 100, name: 'create_user' })
  createUser: string;
}
