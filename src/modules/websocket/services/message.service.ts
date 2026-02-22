import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatMessage } from '../entities/message.entity';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(ChatMessage)
    private messageRepository: Repository<ChatMessage>,
  ) { }

  // 保存聊天消息
  async saveMessage(message: {
    sender: string;
    senderName: string;
    receiver: string;
    receiverName: string;
    content: string;
  }): Promise<ChatMessage> {
    const chatMessage = this.messageRepository.create({
      ...message,
      isRead: false,
    });
    return this.messageRepository.save(chatMessage);
  }

  // 获取两个用户之间的聊天记录
  async getChatHistory(
    user1: string,
    user2: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<ChatMessage[]> {
    return this.messageRepository
      .createQueryBuilder('message')
      .where(
        '(message.sender = :user1 AND message.receiver = :user2) OR (message.sender = :user2 AND message.receiver = :user1)',
        { user1, user2 },
      )
      .orderBy('message.createTime', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();
  }

  // 更新消息为已读
  async markAsRead(messageId: string): Promise<void> {
    await this.messageRepository.update(messageId, { isRead: true });
  }

  // 获取未读消息数量
  async getUnreadCount(userId: string): Promise<number> {
    return this.messageRepository.count({
      where: { receiver: userId, isRead: false },
    });
  }

  // 获取未读消息列表
  async getUnreadMessages(userId: string): Promise<ChatMessage[]> {
    return this.messageRepository.find({
      where: { receiver: userId, isRead: false },
      order: { createTime: 'DESC' },
    });
  }
}
