import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ChatMessage } from '../entities/message.entity';
import { getTableNameByUserIds, CHAT_TABLE_COUNT } from '../utils/chat-session.util';

@Injectable()
export class MessageService {
  private readonly logger = new Logger(MessageService.name);

  constructor(private readonly dataSource: DataSource) {}

  async ensureTables() {
    const connection = this.dataSource;
    const templateTableName = 'chat_messages';

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS \`${tableName}\` LIKE \`${templateTableName}\`
        `);
      } catch (error) {
        this.logger.warn(`Failed to create table ${tableName}: ${error.message}`);
      }
    }
    this.logger.log(`Ensured ${CHAT_TABLE_COUNT} chat message tables`);
  }

  async saveMessage(message: ChatMessage): Promise<ChatMessage> {
    const tableName = getTableNameByUserIds(message.sender, message.receiver);

    const result = await this.dataSource.query(
      `INSERT INTO \`${tableName}\` (sender, receiver, content, isRead, create_time)
       VALUES (?, ?, ?, ?, ?)`,
      [message.sender, message.receiver, message.content, message.isRead, message.createTime]
    );

    return {
      ...message,
      id: result.insertId.toString(),
    };
  }

  async getChatHistory(user1: string, user2: string, limit: number = 50, offset: number = 0) {
    const tableName = getTableNameByUserIds(user1, user2);

    const messages = await this.dataSource.query(
      `SELECT * FROM \`${tableName}\`
       WHERE (sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?)
       ORDER BY create_time DESC
       LIMIT ? OFFSET ?`,
      [user1, user2, user2, user1, limit, offset]
    );

    return messages.map((msg: any) => ({
      id: msg.id,
      sender: msg.sender,
      receiver: msg.receiver,
      content: msg.content,
      isRead: msg.is_read === 1,
      createTime: msg.create_time,
    }));
  }

  async markAsRead(sender: string, receiver?: string) {
    if (!receiver) {
      for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
        const tableName = `chat_messages_${i}`;
        try {
          await this.dataSource.query(
            `UPDATE \`${tableName}\` SET is_read = 1 WHERE id = ?`,
            [sender]
          );
        } catch (error) {
          this.logger.warn(`Failed to mark message as read in table ${tableName}: ${error.message}`);
        }
      }
      return;
    }

    const tableName = getTableNameByUserIds(sender, receiver);

    await this.dataSource.query(
      `UPDATE \`${tableName}\` SET is_read = 1
       WHERE sender = ? AND receiver = ? AND is_read = 0`,
      [sender, receiver]
    );
  }

  async getUnreadCount(userCode: string): Promise<number> {
    let totalCount = 0;

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const [result] = await this.dataSource.query(
          `SELECT COUNT(*) as count FROM \`${tableName}\` WHERE receiver = ? AND is_read = 0`,
          [userCode]
        );
        totalCount += parseInt(result.count) || 0;
      } catch (error) {
        this.logger.warn(`Failed to get unread count from table ${tableName}: ${error.message}`);
      }
    }

    return totalCount;
  }

  async getUnreadMessages(userCode: string, limit: number = 100) {
    let allMessages: any[] = [];

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const messages = await this.dataSource.query(
          `SELECT * FROM \`${tableName}\` WHERE receiver = ? AND is_read = 0 ORDER BY create_time DESC LIMIT ?`,
          [userCode, limit]
        );
        allMessages = allMessages.concat(messages);
      } catch (error) {
        this.logger.warn(`Failed to get unread messages from table ${tableName}: ${error.message}`);
      }
    }

    allMessages.sort((a, b) => b.create_time - a.create_time);

    return allMessages.slice(0, limit).map((msg: any) => ({
      id: msg.id,
      sender: msg.sender,
      receiver: msg.receiver,
      content: msg.content,
      isRead: msg.is_read === 1,
      createTime: msg.create_time,
    }));
  }
}