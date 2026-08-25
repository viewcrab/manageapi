import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 博客专题（系列）：每个用户可创建多个专题，专题聚合多篇文章组成系列。
 * user_id 引用 user.id（VARCHAR(255) 混存 nanoid/UUID），故用 255。
 * cover_file_id 引用 file_record.id。
 */
@Entity('blog_topic')
@Index('idx_topic_user', ['userId'])
export class BlogTopic {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 100, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null = null;

  @Column({
    name: 'cover_file_id',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  coverFileId: string | null = null;

  @Column({ type: 'int', default: 0 })
  sort: number;

  @Column({ length: 10, default: 'published' })
  status: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
}
