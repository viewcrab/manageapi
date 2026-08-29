// src/modules/employee/entities/employee-log.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { nanoid } from 'nanoid';

/**
 * 员工操作日志实体：记录 create/update/delete/resign/restore 及附件操作。
 */
@Entity('employee_log')
export class EmployeeLog {
  /** 日志ID（nanoid 16 位） */
  @PrimaryColumn({ length: 32 })
  id: string = nanoid(16);

  /** 员工用户ID */
  @Column({ name: 'user_id', length: 255 })
  userId: string;

  /** 操作用户ID */
  @Column({ name: 'operator_id', length: 255 })
  operatorId: string;

  /** 操作类型：create/update/delete/resign/restore/attachment_upload/attachment_delete */
  @Column({ length: 50 })
  action: string;

  /** 操作显示名 */
  @Column({ type: 'varchar', name: 'action_label', length: 50, nullable: true })
  actionLabel: string | null;

  /** 修改前数据 */
  @Column({ name: 'before_data', type: 'json', nullable: true })
  beforeData: object | null;

  /** 修改后数据 */
  @Column({ name: 'after_data', type: 'json', nullable: true })
  afterData: object | null;

  /** 备注 */
  @Column({ type: 'varchar', length: 500, nullable: true })
  remark: string | null;

  /** 操作IP */
  @Column({ type: 'varchar', name: 'ip_address', length: 50, nullable: true })
  ipAddress: string | null;

  /** 设备信息 */
  @Column({ type: 'varchar', name: 'user_agent', length: 255, nullable: true })
  userAgent: string | null;

  @CreateDateColumn({ name: 'gmt_create', type: 'datetime', precision: 3 })
  gmtCreate: Date;

  @Column({ name: 'is_deleted', type: 'tinyint', width: 1, default: 0 })
  isDeleted: number;
}
