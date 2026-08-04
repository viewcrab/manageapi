import { getTimeInt } from '@app/utils';
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('chat_messages')
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  sender: string;

  @Column({ type: 'varchar', name: 'sender_name', length: 255 })
  senderName: string;

  @Column({ type: 'varchar', length: 255 })
  receiver: string;

  @Column({ type: 'varchar', name: 'receiver_name', length: 255 })
  receiverName: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @Column({
    type: 'varchar',
    default: 'NORMAL',
    name: 'message_type',
  })
  messageType: string;

  // 语音消息：永久流地址 /api/file/perm-stream/{id}（公开可访问）
  @Column({ name: 'audio_url', type: 'varchar', length: 500, nullable: true })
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
