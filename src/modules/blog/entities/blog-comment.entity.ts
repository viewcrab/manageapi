import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/** 博客评论（单层）：status: normal / deleted（软删）。 */
@Entity('blog_comment')
@Index('idx_comment_article', ['articleId'])
@Index('idx_comment_user', ['userId'])
export class BlogComment {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'article_id', length: 16 })
  articleId: string;

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'like_count', type: 'int', default: 0 })
  likeCount: number;

  @Column({ length: 10, default: 'normal' })
  status: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
}
