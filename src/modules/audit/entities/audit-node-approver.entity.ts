// src/modules/audit/entities/audit-node-approver.entity.ts
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { AuditNodeInstance } from './audit-node-instance.entity';
import { AuditInstance } from './audit-instance.entity';

@Entity('audit_node_approver')
export class AuditNodeApprover {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'node_instance_id', length: 16 })
  nodeInstanceId: string;

  @ManyToOne(() => AuditNodeInstance)
  @JoinColumn({ name: 'node_instance_id' })
  nodeInstance: AuditNodeInstance;

  @Column({ name: 'instance_id', length: 16 })
  instanceId: string;

  @ManyToOne(() => AuditInstance)
  @JoinColumn({ name: 'instance_id' })
  instance: AuditInstance;

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ name: 'selected_by', length: 255 })
  selectedBy: string;

  @Column({ type: 'tinyint', default: 0 })
  status: number; // 0-待审核, 1-已通过, 2-已驳回

  @Column({ length: 500, nullable: true })
  comment: string;

  @Column({ type: 'json', nullable: true })
  attachments: string[];

  @Column({ name: 'audit_time', type: 'int', unsigned: true, nullable: true })
  auditTime: number;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;
}
