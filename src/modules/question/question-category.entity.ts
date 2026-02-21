import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Tree,
  TreeChildren,
  TreeParent,
} from 'typeorm';
import { getTimeInt } from '@app/utils';

/**
 * 试题分类实体
 */
@Entity('question_category')
@Tree('materialized-path')
export class QuestionCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** 分类名称 */
  @Column({ length: 100 })
  name: string;

  /** 分类描述 */
  @Column({ type: 'text', nullable: true })
  description?: string;

  /** 排序 */
  @Column({ default: 0 })
  sort: number;

  /** 是否启用 */
  @Column({ default: 'Y' })
  enabled: string;

  /** 创建时间 */
  @Column({ name: 'create_time', type: 'bigint' })
  createTime: number;

  /** 更新时间 */
  @Column({ name: 'update_time', type: 'bigint' })
  updateTime: number;

  /** 创建人ID */
  @Column({ name: 'create_user_code', length: 50 })
  createUserCode: string;

  /** 子分类 */
  @TreeChildren()
  children: QuestionCategory[];

  /** 父分类 */
  @TreeParent()
  parent?: QuestionCategory;

  constructor() {
    const now = getTimeInt();
    this.createTime = now;
    this.updateTime = now;
  }
}
