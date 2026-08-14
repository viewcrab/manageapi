import { Entity, PrimaryColumn, Column } from 'typeorm';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';

export type GroupRole = 'owner' | 'admin' | 'member';

/**
 * 群成员关系
 * last_read_time 作为该成员在本群的已读分界点：
 * 未读数 = 本群中 create_time > last_read_time 且 sender != 自己的消息数
 */
@Entity('chat_group_member')
export class ChatGroupMember {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'group_id', length: 32 })
  groupId: string;

  @Column({ name: 'user_id', length: 32 })
  userId: string;

  @Column({ length: 10, default: 'member' })
  role: GroupRole;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nickname: string;

  @Column({ name: 'last_read_time', type: 'int', unsigned: true, default: 0 })
  lastReadTime: number;

  @Column({
    name: 'joined_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  joinedTime: number;
}
