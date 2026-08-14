import { Entity, PrimaryColumn, Column } from 'typeorm';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';

/**
 * 群聊元数据
 * 独立于 family（家庭）的通用群概念，对应微信式「群聊」
 */
@Entity('chat_group')
export class ChatGroup {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'group_name', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ name: 'owner_id', length: 32 })
  ownerId: string;

  @Column({ type: 'text', nullable: true })
  announcement: string;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime: number;
}
