// src/modules/audit/entities/audit-node-instance.entity.ts
import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { AuditInstance } from './audit-instance.entity';
import { NodeType, NodeStrategy } from '../enums';

@Entity('audit_node_instance')
export class AuditNodeInstance {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'instance_id', length: 16 })
  instanceId: string;

  @ManyToOne(() => AuditInstance)
  @JoinColumn({ name: 'instance_id' })
  instance: AuditInstance;

  @Column({ name: 'node_template_id', length: 16 })
  nodeTemplateId: string;

  @Column({ name: 'node_name', length: 100 })
  nodeName: string;

  @Column({ name: 'node_order', type: 'int' })
  nodeOrder: number;

  @Column({ name: 'node_type', type: 'varchar', length: 20 })
  nodeType: NodeType;

  @Column({ type: 'char', length: 1 })
  strategy: NodeStrategy;

  @Column({ type: 'tinyint', default: 0 })
  status: number; // 0-待审核/未开始（START 提交即置 2，END 在上一节点完成后置 2）, 1-审核中, 2-已完成

  @Column({ name: 'entered_at', type: 'int', unsigned: true, nullable: true })
  enteredAt: number;

  @Column({ name: 'completed_at', type: 'int', unsigned: true, nullable: true })
  completedAt: number;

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
