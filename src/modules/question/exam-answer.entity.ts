import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ExamRecord } from './exam-record.entity';
import { Question } from './question.entity';
import { getTimeInt } from '@app/utils';

/**
 * 答题记录实体
 */
@Entity('exam_answer')
export class ExamAnswer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 考试记录ID */
  @Column({ name: 'record_id' })
  recordId: string;

  /** 试题ID */
  @Column({ name: 'question_id' })
  questionId: string;

  /** 用户答案 */
  @Column({ type: 'text', nullable: true })
  answer?: string;

  /** 得分 */
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  score?: number;

  /** 是否正确 */
  @Column({ name: 'is_correct', nullable: true })
  isCorrect?: boolean;

  /** 选项随机排列顺序 (JSON数组) */
  @Column({ name: 'option_order', type: 'json', nullable: true })
  optionOrder?: number[];

  /** 批改人ID */
  @Column({ name: 'grader_id', nullable: true })
  graderId?: string;

  /** 批改时间 */
  @Column({ name: 'grade_time', type: 'bigint', nullable: true })
  gradeTime?: number;

  /** 批改评语 */
  @Column({ type: 'text', nullable: true })
  comment?: string;

  /** 创建时间 */
  @Column({ name: 'create_time', type: 'bigint' })
  createTime: number;

  /** 更新时间 */
  @Column({ name: 'update_time', type: 'bigint' })
  updateTime: number;

  /** 关联考试记录 */
  @ManyToOne(() => ExamRecord, (record) => record.id)
  @JoinColumn({ name: 'record_id' })
  examRecord: ExamRecord;

  /** 关联试题 */
  @ManyToOne(() => Question, (question) => question.id)
  @JoinColumn({ name: 'question_id' })
  question: Question;

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
  }
}
