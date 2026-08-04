import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid'; 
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

    // 幂等补齐语音消息列（模板表 + 全部分片表）
    await this.ensureVoiceColumns();
  }

  /**
   * 幂等确保语音消息所需列存在：audio_url / duration
   * 覆盖模板表 chat_messages 与 64 张分片表 chat_messages_0..N
   * 不依赖 TypeORM synchronize（生产环境关闭），已有分片表需显式 ALTER
   */
  private async ensureVoiceColumns() {
    const tables = [
      'chat_messages',
      ...Array.from({ length: CHAT_TABLE_COUNT }, (_, i) => `chat_messages_${i}`),
    ];
    const cols: Array<[string, string]> = [
      ['audio_url', 'VARCHAR(500) NULL'],
      ['duration', 'INT NULL'],
    ];
    for (const t of tables) {
      for (const [col, def] of cols) {
        try {
          const rows: any[] = await this.dataSource.query(
            `SELECT COUNT(*) AS c FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
            [t, col],
          );
          if (parseInt(rows[0]?.c || '0', 10) === 0) {
            await this.dataSource.query(
              `ALTER TABLE \`${t}\` ADD COLUMN \`${col}\` ${def}`,
            );
            this.logger.log(`[ensureVoiceColumns] ${t}.${col} added`);
          }
        } catch (e: any) {
          // 列已存在或其他异常：仅告警，不中断启动
          this.logger.warn(`[ensureVoiceColumns] ${t}.${col} failed: ${e?.message}`);
        }
      }
    }
  }

  async saveMessage(message: ChatMessage): Promise<ChatMessage> {
    const tableName = getTableNameByUserIds(message.sender, message.receiver);

    // 手动生成 UUID
    const id = uuidv4();

    // 如果 message 中已经有 id，使用它；否则生成新的
    const messageId = message.id || id;

    await this.dataSource.query(
      `INSERT INTO \`${tableName}\` (id, sender, sender_name, receiver, receiver_name, content, isRead, message_type, create_time, update_time, audio_url, duration)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        messageId,
        message.sender,
        message.senderName,
        message.receiver,
        message.receiverName,
        message.content,
        message.isRead,
        message.messageType,
        message.createTime,
        message.updateTime,
        message.audioUrl ?? null,
        message.duration ?? null,
      ]
    );

    return {
      ...message,
      id: messageId,
    };
  }

  async getChatHistory(user1: string, user2: string, limit: number = 30, page: number = 1, beforeTime?: number) {
    console.error('=======================================');
    console.error(user1, user2, limit, page, beforeTime);
    const tableName = getTableNameByUserIds(user1, user2);
    const offset = (page - 1) * limit;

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
        messageType: msg.message_type,
        audioUrl: msg.audio_url,
        duration: msg.duration,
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

  async getUnreadCount(userId: string): Promise<number> {
    let totalCount = 0;

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const [result] = await this.dataSource.query(
          `SELECT COUNT(*) as count FROM \`${tableName}\` WHERE receiver = ? AND isRead = 0`,
          [userId]
        );
        totalCount += parseInt(result.count) || 0;
      } catch (error) {
        this.logger.warn(`Failed to get unread count from table ${tableName}: ${error.message}`);
      }
    }

    return totalCount;
  }

  async getUnreadMessages(userId: string, limit: number = 100) {
    let allMessages: any[] = [];

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const messages = await this.dataSource.query(
          `SELECT * FROM \`${tableName}\` WHERE receiver = ? AND isRead = 0 ORDER BY create_time DESC LIMIT ?`,
          [userId, limit]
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
      messageType: msg.message_type,
      audioUrl: msg.audio_url,
      duration: msg.duration,
      createTime: msg.create_time,
    }));
  }
}