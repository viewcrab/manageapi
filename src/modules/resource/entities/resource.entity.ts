// entities/resource.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayToStringTransformer } from '@app/common/decorators';
export type ResourceType = 'MENU' | 'PAGE' | 'ELEMENT';
export type TerminalType = 'PC' | 'APP' | 'MINI_PROGRAM';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
@Entity('resource')
export class Resource {
  @ApiProperty({
    example: 'res_user_list',
    description: '资源唯一标识（UUID 或业务ID）',
  })
  @PrimaryColumn()
  id: string = nanoid(16);

  @ApiProperty({
    example: 'pid',
    description: '父id',
  })
  @Column({ type: 'varchar', nullable: true, length: 16 })
  pid: string | null;

  @ApiProperty({
    example: '用户管理',
    description: '资源显示名称',
  })
  @Column({ length: 100, name: 'resource_name' })
  resourceName: string;

  @ApiProperty({
    example: 'code',
    description: '资源编码',
  })
  @Column({ length: 100, name: 'resource_code', default: null })
  resourceCode?: string;

  @ApiProperty({
    example: '/user/list',
    description: '路由路径或操作标识符\n• 菜单/页面：`/user/list`\n• 按钮：`btn:user:delete`',
  })
  @Column({ length: 255, name: 'resource_path', default: null })
  resourcePath?: string;

  @ApiProperty({
    enum: ['MENU', 'PAGE', 'ELEMENT'],
    example: 'MENU',
    description: '资源类型：\n- `MENU`：侧边栏菜单项\n- `PAGE`：页面入口\n- `ELEMENT`：页面内元素（如按钮）',
  })
  @Column({ type: 'enum', enum: ['MENU', 'PAGE', 'ELEMENT'] })
  type: ResourceType;

  @ApiProperty({
    isArray: true,
    enum: ['PC', 'APP', 'MINI_PROGRAM'],
    example: ['PC', 'APP'],
    description: '适用终端类型（多选）',
  })
  @Column({ type: 'simple-array', name: 'resource_type' })
  resourceType: TerminalType[];

  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（用于多系统隔离），如：`ADMIN`, `CRM`, `ERP`',
  })
  @Column({ length: 50 })
  system: string;

  @ApiPropertyOptional({
    example: 'icon-user',
    description: '图标名称或路径，如 `icon-user` 或 `/assets/icons/user.svg`',
  })
  @Column({ nullable: true, length: 255 })
  icon?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true, // 👈 关键！允许任意 key-value
    example: { order: 10, hidden: false, keepAlive: true },
    description: '扩展属性（JSON对象）',
  })
  @Column({ type: 'json', nullable: true })
  extend?: Record<string, any>;

  @ApiProperty({
    example: 171451751,
    description: '创建时间，时间戳(秒)',
  })
  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    nullable: true,
    default: getTimeInt(),
  })
  createTime: number;

  @ApiProperty({
    example: 1,
    description: '排序',
  })
  @Column({
    name: 'sort',
    type: 'int',
    unsigned: true,
    default: 1,
  })
  sort?: number;

  @ApiProperty({
    example: 171451751,
    description: '最后更新时间 时间戳(秒)',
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
    description: '创建人id',
  })
  @Column({ nullable: true, length: 100, name: 'create_user' })
  createUser: string;

  @ApiProperty({
    example: 'userid',
    description: '更新人id',
  })
  @Column({ nullable: true, length: 100, name: 'update_user' })
  updateUser: string;

  @ApiProperty({
    example: 'Y',
    description: '是否可用',
  })
  @Column({ length: 1, default: 'Y' })
  enabled?: 'Y' | 'N';
}
