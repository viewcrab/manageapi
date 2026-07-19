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
        await connection.query(`
          ALTER TABLE \`${tableName}\` MODIFY COLUMN \`id\` VARCHAR(36) NOT NULL DEFAULT UUID()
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
      `INSERT INTO \`${tableName}\` (sender, sender_name, receiver, receiver_name, content, isRead, message_type, create_time, update_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [message.sender, message.senderName, message.receiver, message.receiverName, message.content, message.isRead, message.messageType, message.createTime, message.updateTime]
    );

    return {
      ...message,
      id: result.insertId.toString(),
    };
  }

  async getChatHistory(user1: string, user2: string, limit: number = 30, page: number = 1, beforeTime?: number) {
    const tableName = getTableNameByUserIds(user1, user2);
    const offset = (page - 1) * limit;
    console.log(tableName);
    console.log('时间', beforeTime);

    // 1. 获取总记录数
    const countQuery = `SELECT COUNT(*) as total FROM \`${tableName}\`
                        WHERE (sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?)`;
    const countParams: any[] = [user1, user2, user2, user1];
    
    // 如果指定了 beforeTime，计数时也要加上时间条件，保持总数与查询结果一致
    let countQueryWithCondition = countQuery;
    const countParamsWithCondition = [...countParams];
    if (beforeTime !== undefined) {
        countQueryWithCondition += ' AND create_time < ?';
        countParamsWithCondition.push(beforeTime);
    }
   
    
    const countResult = await this.dataSource.query(countQueryWithCondition, countParamsWithCondition);
    const total = parseInt(countResult[0]?.total || 0);

    // 2. 获取分页数据
    let query = `SELECT * FROM \`${tableName}\`
                 WHERE (sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?)`;
    const params: any[] = [user1, user2, user2, user1];

    if (beforeTime !== undefined) {
      query += ' AND create_time < ?';
      params.push(beforeTime);
    }

    query += ' ORDER BY create_time DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const messages = await this.dataSource.query(query, params);

    return {
      type: 'CHAT_HISTORY',
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      messages: messages.map((msg: any) => ({
        id: msg.id,
        sender: msg.sender,
        receiver: msg.receiver,
        content: msg.content,
        isRead: msg.isRead === 1,
        createTime: msg.create_time,
      }))
    };
  }

  async markAsRead(sender: string, receiver?: string) {
    if (!receiver) {
      for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
        const tableName = `chat_messages_${i}`;
        try {
          await this.dataSource.query(
            `UPDATE \`${tableName}\` SET isRead = 1 WHERE id = ?`,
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
      `UPDATE \`${tableName}\` SET isRead = 1
       WHERE sender = ? AND receiver = ? AND isRead = 0`,
      [sender, receiver]
    );
  }

  async getUnreadCount(userCode: string): Promise<number> {
    let totalCount = 0;

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const [result] = await this.dataSource.query(
          `SELECT COUNT(*) as count FROM \`${tableName}\` WHERE receiver = ? AND isRead = 0`,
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
          `SELECT * FROM \`${tableName}\` WHERE receiver = ? AND isRead = 0 ORDER BY create_time DESC LIMIT ?`,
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
      isRead: msg.isRead === 1,
      createTime: msg.create_time,
    }));
  }
}