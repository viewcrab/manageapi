// src/modules/audit/entities/audit-instance.entity.ts
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { AuditFlow } from './audit-flow.entity';
import { AuditStatus } from '../enums';

@Entity('audit_instance')
export class AuditInstance {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'flow_id', length: 16 })
  flowId: string;

  @ManyToOne(() => AuditFlow)
  @JoinColumn({ name: 'flow_id' })
  flow: AuditFlow;

  @Column({ name: 'parent_instance_id', length: 16, nullable: true })
  parentInstanceId: string;

  @Column({ name: 'instance_version', type: 'int', default: 1 })
  instanceVersion: number;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'json', nullable: true })
  attachments: string[];

  @Column({ length: 500, nullable: true })
  remark: string;

  @Column({ name: 'applicant_id', length: 255 })
  applicantId: string;

  @Column({ type: 'tinyint', default: AuditStatus.DRAFT })
  status: AuditStatus;

  @Column({ name: 'current_node_id', length: 16, nullable: true })
  currentNodeId: string;

  @Column({ name: 'current_node_order', type: 'int', default: 1 })
  currentNodeOrder: number;

  @Column({ name: 'start_node_id', length: 16 })
  startNodeId: string;

  @Column({ name: 'end_node_id', length: 16 })
  endNodeId: string;

  @Column({ name: 'is_latest', type: 'char', length: 1, default: 'Y' })
  isLatest: string;

  @Column({ name: 'submitted_at', type: 'int', unsigned: true, nullable: true })
  submittedAt: number;

  @Column({ name: 'withdrawn_at', type: 'int', unsigned: true, nullable: true })
  withdrawnAt: number;

  @Column({ name: 'abandoned_at', type: 'int', unsigned: true, nullable: true })
  abandonedAt: number;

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
