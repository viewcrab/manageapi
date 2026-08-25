// src/modules/audit/entities/audit-withdraw-history.entity.ts
import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

@Entity('audit_withdraw_history')
export class AuditWithdrawHistory {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'instance_id', length: 16 })
  instanceId: string;

  @Column({ name: 'parent_instance_id', length: 16, nullable: true })
  parentInstanceId: string;

  @Column({ name: 'applicant_id', length: 255 })
  applicantId: string;

  @Column({ length: 255, nullable: true })
  reason: string;

  @Column({ name: 'current_node_at_withdraw', length: 16 })
  currentNodeAtWithdraw: string;

  @Column({
    name: 'withdrawn_at',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  withdrawnAt: number;

  @Column({ name: 'resubmit_at', type: 'int', unsigned: true, nullable: true })
  resubmitAt: number;
}
