import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/** 点赞记录：target_type = article | comment。唯一(user_id,target_type,target_id)。 */
@Entity('blog_like')
@Index('uq_like_user_target', ['userId', 'targetType', 'targetId'], {
  unique: true,
})
export class BlogLike {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_id', length: 255 })
  userId: string;

  @Column({ name: 'target_type', length: 10 })
  targetType: string;

  @Column({ name: 'target_id', length: 16 })
  targetId: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;
}
