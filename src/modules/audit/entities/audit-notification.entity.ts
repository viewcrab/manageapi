// src/modules/audit/entities/audit-notification.entity.ts
import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';
import { NotificationType } from '../enums';

@Entity('audit_notification')
export class AuditNotification {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'instance_id', length: 16 })
  instanceId: string;

  @Column({ name: 'node_instance_id', length: 16, nullable: true })
  nodeInstanceId: string;

  @Column({ name: 'receiver_id', length: 255 })
  receiverId: string;

  @Column({ name: 'type', type: 'varchar', length: 20 })
  type: NotificationType;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ name: 'is_read', type: 'char', length: 1, default: 'N' })
  isRead: string;

  @Column({ name: 'read_time', type: 'int', unsigned: true, nullable: true })
  readTime: number;

  @Column({ name: 'push_status', type: 'tinyint', default: 0 })
  pushStatus: number; // 0-待推送, 1-已推送, 2-推送失败

  @Column({ name: 'push_time', type: 'int', unsigned: true, nullable: true })
  pushTime: number;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;
}
