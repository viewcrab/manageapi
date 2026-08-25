// src/modules/audit/entities/audit-flow.entity.ts
import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

@Entity('audit_flow')
export class AuditFlow {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ length: 100 })
  name: string;

  @Column({ length: 255, nullable: true })
  description: string;

  @Column({ name: 'is_system', type: 'char', length: 1, default: 'N' })
  isSystem: string;

  @Column({ type: 'char', length: 1, default: 'Y' })
  enabled: string;

  @Column({ name: 'create_user', length: 255, nullable: true })
  createUser: string;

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
}
