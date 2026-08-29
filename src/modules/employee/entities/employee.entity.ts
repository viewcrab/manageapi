// src/modules/employee/entities/employee.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { User } from '@app/entities/user.entity';
import { Architecture } from '@app/modules/architecture/entities/architecture.entity';
import { EmployeeAttachment } from './employee-attachment.entity';

/**
 * 员工实体（阿里规范：gmt_create/gmt_modified 审计、is_deleted 逻辑删除、version 乐观锁）。
 *
 * 注意：user_id 为主键并直接引用 user.id（VARCHAR(255)），因此本表所有引用类字段
 * （supervisor_id / architecture_id）统一使用 VARCHAR(255) 保证 JOIN 类型一致。
 */
@Entity('employee')
export class Employee {
  /** 用户ID（主键，关联 user.id） */
  @PrimaryColumn({ name: 'user_id', length: 255 })
  userId: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  /** 工号 */
  @Column({ name: 'employee_no', length: 32 })
  employeeNo: string;

  /** 入职日期 */
  @Column({ name: 'entry_date', type: 'date' })
  entryDate: string;

  /** 离职日期 */
  @Column({ name: 'resign_date', type: 'date', nullable: true })
  resignDate: string | null;

  /** 岗位编码（POSITION 快码 value） */
  @Column({
    type: 'varchar',
    name: 'position_code',
    length: 50,
    nullable: true,
  })
  positionCode: string | null;

  /** 职级编码（POSITION_LEVEL 快码 value） */
  @Column({
    type: 'varchar',
    name: 'position_level_code',
    length: 50,
    nullable: true,
  })
  positionLevelCode: string | null;

  /** 状态：probation / active / resigned */
  @Column({ length: 20, default: 'probation' })
  status: string;

  /** 架构节点ID（关联 architecture.id） */
  @Column({
    type: 'varchar',
    name: 'architecture_id',
    length: 255,
    nullable: true,
  })
  architectureId: string | null;

  @ManyToOne(() => Architecture, { nullable: true })
  @JoinColumn({ name: 'architecture_id' })
  architecture: Architecture | null;

  /** 直属上级（指向 employee.user_id） */
  @Column({
    type: 'varchar',
    name: 'supervisor_id',
    length: 255,
    nullable: true,
  })
  supervisorId: string | null;

  /** 上级 */
  @ManyToOne(() => Employee, (e) => e.subordinates, { nullable: true })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: Employee | null;

  /** 下级 */
  @OneToMany(() => Employee, (e) => e.supervisor)
  subordinates: Employee[];

  /** 附件 */
  @OneToMany(() => EmployeeAttachment, (a) => a.employee)
  attachments: EmployeeAttachment[];

  @Column({ type: 'varchar', name: 'work_phone', length: 20, nullable: true })
  workPhone: string | null;

  @Column({ type: 'varchar', name: 'work_email', length: 100, nullable: true })
  workEmail: string | null;

  /** 银行卡号（AES-256-GCM 加密后密文） */
  @Column({
    type: 'varchar',
    name: 'bank_card_no',
    length: 255,
    nullable: true,
  })
  bankCardNo: string | null;

  @Column({ type: 'varchar', name: 'bank_name', length: 100, nullable: true })
  bankName: string | null;

  @Column({ type: 'varchar', name: 'bank_branch', length: 200, nullable: true })
  bankBranch: string | null;

  @Column({
    type: 'varchar',
    name: 'bank_account_name',
    length: 100,
    nullable: true,
  })
  bankAccountName: string | null;

  @Column({
    type: 'varchar',
    name: 'bank_province',
    length: 50,
    nullable: true,
  })
  bankProvince: string | null;

  @Column({ type: 'varchar', name: 'bank_city', length: 50, nullable: true })
  bankCity: string | null;

  @Column({
    type: 'varchar',
    name: 'bank_swift_code',
    length: 20,
    nullable: true,
  })
  bankSwiftCode: string | null;

  @Column({
    type: 'varchar',
    name: 'emergency_contact',
    length: 100,
    nullable: true,
  })
  emergencyContact: string | null;

  @Column({
    type: 'varchar',
    name: 'emergency_phone',
    length: 20,
    nullable: true,
  })
  emergencyPhone: string | null;

  @Column({
    type: 'varchar',
    name: 'emergency_relation',
    length: 50,
    nullable: true,
  })
  emergencyRelation: string | null;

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

  @Column({ default: 0 })
  version: number;

  @Column({ type: 'json', nullable: true })
  ext: object | null;
}
