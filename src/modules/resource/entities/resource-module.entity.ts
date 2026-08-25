import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { User } from '@app/entities/user.entity';
/**
 * 资源模块表 resource_module
 * 用于分组管理 resource 表中的资源，system 字段与 resource.system 关联
 */
@Entity('resource_module')
@Index(['system'], { unique: true })
export class ResourceModule {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ length: 100 })
  name: string;

  /** 所属系统，与 resource.system 关联，唯一 */
  @Column({ length: 50, unique: true })
  system: string;

  @Column({ nullable: true, length: 255 })
  description?: string;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime: number;

  @Column({ name: 'create_user', length: 100, nullable: true })
  createUser?: string;
}
