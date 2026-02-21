import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Question } from './question.entity';
import { ExamRecord } from './exam-record.entity';
import { getTimeInt } from '@app/utils';

/**
 * 用户错题本实体
 */
@Entity('user_wrong_question')
@Index(['userId', 'questionId'], { unique: true })
export class UserWrongQuestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 用户ID */
  @Column({ name: 'user_id' })
  userId: string;

  /** 试题ID */
  @Column({ name: 'question_id' })
  questionId: string;

  /** 考试记录ID */
  @Column({ name: 'record_id', nullable: true })
  recordId?: string;

  /** 用户答案 */
  @Column({ type: 'text', nullable: true })
  userAnswer?: string;

  /** 正确答案 */
  @Column({ type: 'text', nullable: true })
  correctAnswer?: string;

  /** 错误次数 */
  @Column({ name: 'wrong_count', default: 1 })
  wrongCount: number;

  /** 最后错误时间 */
  @Column({ name: 'last_wrong_time', type: 'bigint' })
  lastWrongTime: number;

  /** 是否已掌握 */
  @Column({ name: 'is_mastered', default: false })
  isMastered: boolean;

  /** 掌握时间 */
  @Column({ name: 'mastered_time', type: 'bigint', nullable: true })
  masteredTime?: number;

  /** 备注 */
  @Column({ type: 'text', nullable: true })
  remark?: string;

  /** 创建时间 */
  @Column({ name: 'create_time', type: 'bigint' })
  createTime: number;

  /** 更新时间 */
  @Column({ name: 'update_time', type: 'bigint' })
  updateTime: number;

  /** 关联试题 */
  @ManyToOne(() => Question, (question) => question.id)
  @JoinColumn({ name: 'question_id' })
  question: Question;

  /** 关联考试记录 */
  @ManyToOne(() => ExamRecord, (record) => record.id)
  @JoinColumn({ name: 'record_id' })
  examRecord: ExamRecord;

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
    this.lastWrongTime = now;
  }
}
