import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ExamPaper } from './exam-paper.entity';
import { Question } from './question.entity';

/**
 * 试卷试题关联实体
 */
@Entity('exam_paper_question')
export class ExamPaperQuestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 试卷ID */
  @Column({ name: 'paper_id' })
  paperId: string;

  /** 试题ID */
  @Column({ name: 'question_id' })
  questionId: string;

  /** 排序 */
  @Column({ default: 0 })
  sort: number;

  /** 该题在试卷中的分值 */
  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score: number;

  /** 关联试卷 */
  @ManyToOne(() => ExamPaper, (paper) => paper.questions)
  @JoinColumn({ name: 'paper_id' })
  examPaper: ExamPaper;

  /** 关联试题 */
  @ManyToOne(() => Question, (question) => question.id)
  @JoinColumn({ name: 'question_id' })
  question: Question;
}
