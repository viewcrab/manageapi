import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/** 收藏记录：唯一(user_id, article_id)。 */
@Entity('blog_favorite')
@Index('uq_fav_user_article', ['userId', 'articleId'], { unique: true })
export class BlogFavorite {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ name: 'article_id', length: 16 })
  articleId: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;
}
