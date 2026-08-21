// entities/role.entity.ts
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { User } from '@app/entities/user.entity';
export type RoleType = 'ADMIN' | 'MORMAL';

@Entity('role')
export class Role {
  @ApiProperty({
    example: 'role_admin',
    description: '角色唯一标识',
  })
  @PrimaryColumn()
  id: string = nanoid(16);

  @ApiProperty({
    example: '系统管理员',
    description: '角色名称',
  })
  @Column({ length: 100, name: 'role_name' })
  roleName: string;

  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（与 resource.system 对齐）',
  })
  @Column({ length: 50 })
  system: string;

  @ApiProperty({
    example: ['ADMIN'],
    description: '角色类型',
  })
  @Column({ length: 50, name: 'role_type' })
  roleType: string;

  @ApiPropertyOptional({
    example: '拥有所有权限',
    description: '角色描述',
  })
  @Column({ nullable: true, length: 255, name: 'description' })
  description?: string;

  @ApiProperty({
    example: 171451751,
    description: '创建时间，时间戳(秒)',
  })
  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @ApiProperty({
    example: 'userid',
    description: '创建人ID',
  })
  @Column({ nullable: true, length: 100, name: 'create_user' })
  createUser: string;

  @ApiProperty({
    example: 171451751,
    description: '最后更新时间，时间戳(秒)',
  })
  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  updateTime: number;

  @ApiProperty({
    example: 'userid',
    description: '更新人ID',
  })
  @Column({ nullable: true, length: 100, name: 'update_user' })
  updateUser?: string;

  @ApiProperty({
    example: 'Y',
    description: '是否启用',
  })
  @Column({ length: 1, default: 'Y' })
  enabled: 'Y' | 'N' = 'Y';

  // 👇 新增：仅用于查询的虚拟关系（不持久化）
  @ManyToOne(() => User)
  @JoinColumn({ name: 'create_user' }) // 显式指定外键列
  createUserName: string;
}
