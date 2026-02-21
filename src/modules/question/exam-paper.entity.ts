import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { getTimeInt } from '@app/utils';
import { ExamPaperQuestion } from './exam-paper-question.entity';
import { ExamPaperSection } from './exam-paper-section.entity';

/**
 * 试卷实体
 */
@Entity('exam_paper')
export class ExamPaper {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 试卷标题 */
  @Column({ length: 200 })
  title: string;

  /** 试卷描述 */
  @Column({ type: 'text', nullable: true })
  description?: string;

  /** 总分 */
  @Column({
    name: 'total_score',
    type: 'decimal',
    precision: 8,
    scale: 2,
    default: 100,
  })
  totalScore: number;

  /** 及格分数 */
  @Column({
    name: 'pass_score',
    type: 'decimal',
    precision: 8,
    scale: 2,
    default: 60,
  })
  passScore: number;

  /** 考试时长(分钟) */
  @Column({ name: 'time_limit', nullable: true })
  timeLimit?: number;

  /** 是否随机排列题目顺序 */
  @Column({ name: 'is_question_random', default: false })
  isQuestionRandom: boolean;

  /** 是否启用 */
  @Column({ default: 'Y' })
  enabled: string;

  /** 创建时间（秒级时间戳） */
  @Column({ name: 'create_time', type: 'bigint' })
  createTime: number;

  /** 更新时间（秒级时间戳） */
  @Column({ name: 'update_time', type: 'bigint' })
  updateTime: number;

  /** 创建人ID */
  @Column({ name: 'create_user_code', length: 50 })
  createUserCode: string;

  /** 试卷部分（大题）关联 */
  @OneToMany(() => ExamPaperSection, (section) => section.examPaper, {
    cascade: true,
  })
  @JoinColumn({ name: 'id', referencedColumnName: 'paper_id' })
  sections: ExamPaperSection[];

  /** 试卷试题关联 */
  @OneToMany(() => ExamPaperQuestion, (epq) => epq.examPaper, { cascade: true })
  @JoinColumn({ name: 'id', referencedColumnName: 'paper_id' })
  questions: ExamPaperQuestion[];

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
  }
}
