import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { ExamPaper } from './exam-paper.entity';
import { ExamPaperQuestion } from './exam-paper-question.entity';

/**
 * 试卷部分（大题）实体
 * 用于支持试卷分多个部分，如：第一大题单选题、第二大题多选题等
 */
@Entity('exam_paper_section')
export class ExamPaperSection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 试卷ID */
  @Column({ name: 'paper_id' })
  paperId: string;

  /** 部分标题，如：第一大题、选择题等 */
  @Column({ length: 100 })
  title: string;

  /** 部分描述 */
  @Column({ type: 'text', nullable: true })
  description?: string;

  /** 题型 */
  @Column({ length: 20 })
  type: string;

  /** 排序 */
  @Column({ default: 0 })
  sort: number;

  /** 该部分每题分值 */
  @Column({
    name: 'score_per_question',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 1,
  })
  scorePerQuestion: number;

  /** 关联试卷 */
  @ManyToOne(() => ExamPaper, (paper) => paper.sections)
  @JoinColumn({ name: 'paper_id' })
  examPaper: ExamPaper;

  /** 该部分下的试题 */
  @OneToMany(() => ExamPaperQuestion, (epq) => epq.section, { cascade: true })
  questions: ExamPaperQuestion[];
}
