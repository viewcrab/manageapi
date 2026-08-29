// src/modules/audit/entities/audit-node-template.entity.ts
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { AuditFlow } from './audit-flow.entity';
import { NodeType, NodeStrategy } from '../enums';

@Entity('audit_node_template')
export class AuditNodeTemplate {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'flow_id', length: 16 })
  flowId: string;

  @ManyToOne(() => AuditFlow)
  @JoinColumn({ name: 'flow_id' })
  flow: AuditFlow;

  @Column({ name: 'node_name', length: 100 })
  nodeName: string;

  @Column({ name: 'node_order', type: 'int' })
  nodeOrder: number;

  @Column({
    name: 'node_type',
    type: 'varchar',
    length: 20,
    default: NodeType.APPROVE,
  })
  nodeType: NodeType;

  @Column({ type: 'char', length: 1, default: NodeStrategy.ANY })
  strategy: NodeStrategy;

  @Column({ name: 'approver_count', type: 'int', default: 0 })
  approverCount: number;

  @Column({ type: 'char', length: 1, default: 'Y' })
  enabled: string;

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
