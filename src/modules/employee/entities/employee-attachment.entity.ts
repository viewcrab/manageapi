// src/modules/employee/entities/employee-attachment.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { nanoid } from 'nanoid';
import { Employee } from './employee.entity';

/**
 * 员工附件实体：与 employee.user_id 关联，file_id 关联 file_record.id。
 */
@Entity('employee_attachment')
export class EmployeeAttachment {
  /** 附件ID（nanoid 16 位） */
  @PrimaryColumn({ length: 32 })
  id: string = nanoid(16);

  /** 关联 employee.user_id */
  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @ManyToOne(() => Employee, (e) => e.attachments)
  @JoinColumn({ name: 'user_id' })
  employee: Employee;

  /** 分类：id_card/education/contract/photo/resume/... */
  @Column({ length: 50 })
  category: string;

  /** 分类显示名 */
  @Column({
    type: 'varchar',
    name: 'category_label',
    length: 50,
    nullable: true,
  })
  categoryLabel: string | null;

  /** 关联 file_record.id */
  @Column({ name: 'file_id', length: 255 })
  fileId: string;

  /** 原始文件名 */
  @Column({ name: 'file_name', length: 255 })
  fileName: string;

  /** 文件大小（字节） */
  @Column({ name: 'file_size', type: 'int', unsigned: true })
  fileSize: number;

  /** MIME 类型 */
  @Column({ type: 'varchar', name: 'mime_type', length: 100, nullable: true })
  mimeType: string | null;

  /** 备注 */
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  /** 是否必填 */
  @Column({ name: 'is_required', type: 'tinyint', width: 1, default: 0 })
  isRequired: number;

  /** 排序 */
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'gmt_create', type: 'datetime', precision: 3 })
  gmtCreate: Date;

  @UpdateDateColumn({ name: 'gmt_modified', type: 'datetime', precision: 3 })
  gmtModified: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  creator: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  modifier: string | null;

  @Column({ name: 'is_deleted', type: 'tinyint', width: 1, default: 0 })
  isDeleted: number;
}
