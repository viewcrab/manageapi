import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';

/**
 * 博客文章：content 存 Markdown 源文本（SSR 端渲染，杜绝 XSS）。
 * status: draft / published / deleted（软删）。
 * 计数列冗余，点赞/收藏/评论在事务内 ±1；hot_score = view + like*3 + comment*5。
 */
@Entity('blog_article')
@Index('idx_article_user', ['userId'])
@Index('idx_article_topic', ['topicId'])
@Index('idx_article_publish', ['status', 'publishTime'])
@Index('idx_article_hot', ['status', 'hotScore'])
export class BlogArticle {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ name: 'topic_id', type: 'varchar', length: 16, nullable: true })
  topicId: string | null = null;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  summary: string | null = null;

  @Column({ type: 'mediumtext' })
  content: string;

  @Column({
    name: 'cover_file_id',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  coverFileId: string | null = null;

  /** 封面永久免登录地址（perm-anon，生成后直接存储，展示时优先使用） */
  @Column({
    name: 'cover_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  coverUrl: string | null = null;

  @Column({ length: 10, default: 'draft' })
  status: string;

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @Column({ name: 'like_count', type: 'int', default: 0 })
  likeCount: number;

  @Column({ name: 'favorite_count', type: 'int', default: 0 })
  favoriteCount: number;

  @Column({ name: 'comment_count', type: 'int', default: 0 })
  commentCount: number;

  @Column({ name: 'hot_score', type: 'int', default: 0 })
  hotScore: number;

  @Column({ name: 'publish_time', type: 'int', unsigned: true, nullable: true })
  publishTime: number | null = null;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
}
