import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ExamPaper } from './exam-paper.entity';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';

/**
 * 考试状态枚举
 */
export enum ExamStatus {
  /** 进行中 */
  IN_PROGRESS = 'IN_PROGRESS',
  /** 已提交 */
  SUBMITTED = 'SUBMITTED',
  /** 批改中 */
  GRADING = 'GRADING',
  /** 已完成 */
  COMPLETED = 'COMPLETED',
}

/**
 * 考试记录实体
 */
@Entity('exam_record')
export class ExamRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 试卷ID */
  @Column({ name: 'paper_id' })
  paperId: string;

  /** 用户ID */
  @Column({ name: 'user_id' })
  userId: string;

  /** 开始时间 */
  @Column({ name: 'start_time', type: 'bigint' })
  startTime: number;

  /** 结束时间 */
  @Column({ name: 'end_time', type: 'bigint', nullable: true })
  endTime?: number;

  /** 总得分 */
  @Column({
    name: 'total_score',
    type: 'decimal',
    precision: 8,
    scale: 2,
    nullable: true,
  })
  totalScore?: number;

  /** 状态 */
  @Column({
    type: 'enum',
    enum: ExamStatus,
    default: ExamStatus.IN_PROGRESS,
  })
  status: ExamStatus;

  /** 创建时间 */
  @Column({ name: 'create_time', type: 'bigint' })
  createTime: number;

  /** 更新时间 */
  @Column({ name: 'update_time', type: 'bigint' })
  updateTime: number;

  /** 关联试卷 */
  @ManyToOne(() => ExamPaper, (paper) => paper.id)
  @JoinColumn({ name: 'paper_id' })
  examPaper: ExamPaper;

  /** 关联用户 */
  @ManyToOne(() => User, (user) => user.id, {
    createForeignKeyConstraints: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: User;

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
    this.startTime = now;
  }
}
