import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { QuestionType } from './enums/question-type.enum';
import { Difficulty } from './enums/difficulty.enum';
import { getTimeInt } from '@app/utils';

/**
 * 选项接口
 */
export interface QuestionOption {
  /** 选项key，如 A、B、C、D */
  key: string;
  /** 选项内容 */
  label: string;
}

/**
 * 试题实体
 */
@Entity('question')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 题目标题 */
  @Column({ length: 200 })
  title: string;

  /** 题型 */
  @Column({
    type: 'enum',
    enum: QuestionType,
    default: QuestionType.SINGLE,
  })
  type: QuestionType;

  /** 题目内容 */
  @Column({ type: 'text', nullable: true })
  content?: string;

  /** 选项（JSON数组，用于选择题） */
  @Column({ type: 'json', nullable: true })
  options?: QuestionOption[];

  /** 正确答案 */
  @Column({ type: 'text', nullable: true })
  answer?: string;

  /** 分值 */
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 1 })
  score: number;

  /** 答案解析 */
  @Column({ type: 'text', nullable: true })
  analysis?: string;

  /** 难度 */
  @Column({
    type: 'enum',
    enum: Difficulty,
    default: Difficulty.MEDIUM,
  })
  difficulty: Difficulty;

  /** 分类ID */
  @Column({ name: 'category_id', nullable: true })
  categoryId?: string;

  /** 是否随机排列选项 */
  @Column({ name: 'is_options_random', default: false })
  isOptionsRandom: boolean;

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

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
  }
}
