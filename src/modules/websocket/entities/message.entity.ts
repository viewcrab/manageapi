import { getTimeInt } from '@app/utils';
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('chat_messages')
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 32 }) // user id (nanoid 16, uuid 32) 足够
  sender: string;

  @Column({ type: 'varchar', name: 'sender_name', length: 100 }) // 昵称一般不超 100 字
  senderName: string;

  @Column({ type: 'varchar', length: 32 })
  receiver: string;

  @Column({ type: 'varchar', name: 'receiver_name', length: 100 })
  receiverName: string;

  @Column({
    type: 'varchar',
    length: 10,
    default: 'SINGLE',
    name: 'chat_type',
  }) // SINGLE | GROUP
  chatType?: string;

  @Column({ type: 'varchar', length: 32, name: 'group_id', nullable: true })
  groupId?: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'NORMAL',
    name: 'message_type',
  }) // NORMAL/AUDIO/IMAGE 等枚举，20 字符足够
  messageType: string;

  // 语音消息：永久流地址 /api/file/perm-stream/{id}（公开可访问）
  // 改 TEXT off-page，避免 varchar(500) 占行内 2000B 导致 chat_messages* 65 张表接近行大小阈值
  @Column({ name: 'audio_url', type: 'text', nullable: true })
  audioUrl: string;

  // 语音消息时长（秒）
  @Column({ type: 'int', nullable: true })
  duration: number;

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
