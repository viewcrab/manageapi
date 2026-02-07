// entities/role-resource.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

@Entity('role_resource')
export class RoleResource {
  @ApiProperty({ example: 'rr_abc123', description: '关联ID（可选）' })
  @PrimaryColumn()
  id: string = nanoid(16);

  @ApiProperty({ example: 'role_admin', description: '角色ID' })
  @PrimaryColumn()
  @Column({ length: 16, name: 'role_id' })
  roleId: string;

  @ApiProperty({ example: 'res_user_list', description: '资源ID' })
  @Column({ length: 16, name: 'resource_id' })

  @ApiProperty({
    isArray: true,
    example: ['PC', 'APP'],
    description: '菜单id',
  })
  @Column({ type: 'simple-array', name: 'resource_ids' })
  resourceIds: string[];

  @ApiProperty({
    isArray: true,
    example: ['PC', 'APP'],
    description: '元素id',
  })
  @Column({ type: 'simple-array', name: 'element_ids' })
  elementIds: string[];

  @ApiProperty({
    example: 171451751,
    description: '授权时间，时间戳(秒)',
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
    description: '授权人ID',
  })
  @Column({ nullable: true, length: 100, name: 'create_user' })
  createUser: string;
}