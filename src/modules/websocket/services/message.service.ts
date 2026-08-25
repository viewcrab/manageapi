import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DataSource, In } from 'typeorm';
import { ChatMessage } from '../entities/message.entity';
import {
  getTableNameByUserIds,
  CHAT_TABLE_COUNT,
} from '../utils/chat-session.util';
import { User } from '@app/entities/user.entity';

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
        this.logger.warn(
          `Failed to create table ${tableName}: ${error.message}`,
        );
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
      ...Array.from(
        { length: CHAT_TABLE_COUNT },
        (_, i) => `chat_messages_${i}`,
      ),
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
          this.logger.warn(
            `[ensureVoiceColumns] ${t}.${col} failed: ${e?.message}`,
          );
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
      ],
    );

    return {
      ...message,
      id: messageId,
    };
  }

  async getChatHistory(
    user1: string,
    user2: string,
    limit: number = 30,
    page: number = 1,
    beforeTime?: number,
  ) {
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

    const countResult = await this.dataSource.query(
      countQueryWithCondition,
      countParamsWithCondition,
    );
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
      })),
    };
  }

  async markAsRead(sender: string, receiver?: string) {
    if (!receiver) {
      for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
        const tableName = `chat_messages_${i}`;
        try {
          await this.dataSource.query(
            `UPDATE \`${tableName}\` SET isRead = 1 WHERE id = ?`,
            [sender],
          );
        } catch (error) {
          this.logger.warn(
            `Failed to mark message as read in table ${tableName}: ${error.message}`,
          );
        }
      }
      return;
    }

    const tableName = getTableNameByUserIds(sender, receiver);

    await this.dataSource.query(
      `UPDATE \`${tableName}\` SET isRead = 1
       WHERE sender = ? AND receiver = ? AND isRead = 0`,
      [sender, receiver],
    );
  }

  /**
   * 批量标记一个会话的未读消息为已读
   * 遍历 64 张分片表，把 peerId 发给 userId 的所有未读消息标记为已读
   * 用于：进入聊天页时清空未读数
   *
   * @param userId 当前登录用户 id（消息的 receiver）
   * @param peerId 对方用户 id（消息的 sender）
   */
  async markConversationRead(userId: string, peerId: string): Promise<void> {
    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        await this.dataSource.query(
          `UPDATE \`${tableName}\` SET isRead = 1 WHERE sender = ? AND receiver = ? AND isRead = 0`,
          [peerId, userId],
        );
      } catch (error) {
        this.logger.warn(
          `markConversationRead: table ${tableName} failed: ${error.message}`,
        );
      }
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    let totalCount = 0;

    for (let i = 0; i < CHAT_TABLE_COUNT; i++) {
      const tableName = `chat_messages_${i}`;
      try {
        const [result] = await this.dataSource.query(
          `SELECT COUNT(*) as count FROM \`${tableName}\` WHERE receiver = ? AND isRead = 0`,
          [userId],
        );
        totalCount += parseInt(result.count) || 0;
      } catch (error) {
        this.logger.warn(
          `Failed to get unread count from table ${tableName}: ${error.message}`,
        );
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
          [userId, limit],
        );
        allMessages = allMessages.concat(messages);
      } catch (error) {
        this.logger.warn(
          `Failed to get unread messages from table ${tableName}: ${error.message}`,
        );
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

  /**
   * 获取最近对话人列表
   * 遍历 64 张分片表，按对端用户聚合，取最近消息时间/内容/未读数
   * 跨端共用：Flutter "消息" tab 和 PC ChatWindow "最近会话" tab 都调这个
   *
   * ⚠️ 重要：chat_messages 表的 sender/receiver 列存的是 **user.id**，
   * 不是 userCode（见 websocket.gateway.ts handleChatMessage 注释
   * "sender / receiver 统一使用用户 id"，以及 web_socket_service.dart
   * sendChatMessage 里 'sender': me?.id）。
   * 所以这里直接用 userId 查消息表，peer_id 也是 user.id，
   * 可以直接用 id 去 user 表批量查补全信息。
   *
   * 不过滤在线状态——只要有过消息往来就返回，isOnline 只是个标记字段。
   *
   * @param userId 当前登录用户 id（JWT 解析得到，等于消息表里的 sender/receiver 值）
   * @param page 页码（1-based）
   * @param pageSize 每页数量
   * @param onlineIds 在线用户 id 集合（由 controller 调 WebSocketGatewayService.getOnlineUsers 后传入）
   */
  async getRecentConversations(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
    onlineIds?: Set<string>,
  ): Promise<{
    list: Array<{
      peerId: string;
      peerName: string;
      peerAvatar: string;
      peerMobile: string;
      peerUserCode: string;
      lastContent: string;
      lastMessageType: string;
      lastTime: number;
      unread: number;
      isOnline: boolean;
    }>;
    total: number;
    page: number;
    pageSize: number;
  }> {
    const userRepository = this.dataSource.getRepository(User);

    // 1. 并发查 64 张分片表，按对端 user.id 聚合
    // ⚠️ 列名注意：
    //   - isRead 是驼峰（entity 未设 name，列名=属性名），不是 is_read
    //   - create_time / message_type 是下划线（entity 显式设了 name）
    //   - COALESCE(content,'') 避免 GROUP_CONCAT 跳过 NULL 导致 last_content/last_type 错位
    const tableQueries = Array.from({ length: CHAT_TABLE_COUNT }, (_, i) => {
      const tableName = `chat_messages_${i}`;
      return this.dataSource
        .query(
          `SELECT
           CASE WHEN sender = ? THEN receiver ELSE sender END AS peer_id,
           MAX(create_time) AS last_time,
           SUBSTRING_INDEX(GROUP_CONCAT(COALESCE(content,'') ORDER BY create_time DESC SEPARATOR '|||'), '|||', 1) AS last_content,
           SUBSTRING_INDEX(GROUP_CONCAT(message_type ORDER BY create_time DESC SEPARATOR '|||'), '|||', 1) AS last_type,
           SUM(CASE WHEN receiver = ? AND isRead = 0 THEN 1 ELSE 0 END) AS unread
         FROM \`${tableName}\`
         WHERE sender = ? OR receiver = ?
         GROUP BY peer_id`,
          [userId, userId, userId, userId],
        )
        .catch((err: any) => {
          // 单表查询失败不阻断整体（参考 getUnreadCount 的容错策略）
          this.logger.warn(
            `getRecentConversations: table ${tableName} failed: ${err?.message}`,
          );
          return [];
        });
    });

    const allResults: any[] = (await Promise.all(tableQueries)).flat();
    this.logger.debug(
      `getRecentConversations: userId=${userId}, rawRows=${allResults.length}`,
    );

    // 2. 跨表合并：同一 peer_id 在不同分片表都可能出现（不同用户对的分片不同），
    //    取 last_time 最大那条
    const peerMap = new Map<string, any>();
    for (const row of allResults) {
      if (!row || !row.peer_id) continue;
      const existing = peerMap.get(row.peer_id);
      if (!existing || Number(row.last_time) > Number(existing.last_time)) {
        peerMap.set(row.peer_id, row);
      }
    }

    // 3. 按 last_time DESC 排序
    const sortedPeers = Array.from(peerMap.values()).sort(
      (a, b) => Number(b.last_time) - Number(a.last_time),
    );
    const total = sortedPeers.length;

    // 4. 内存分页
    const startIdx = (page - 1) * pageSize;
    const pagedPeers = sortedPeers.slice(startIdx, startIdx + pageSize);

    if (pagedPeers.length === 0) {
      return { list: [], total, page, pageSize };
    }

    // 5. 批量按 user.id 反查 user 表（pwd 是 select:false，不会泄露）
    const peerIds = pagedPeers.map((p) => p.peer_id);
    const users = await userRepository.find({
      where: { id: In(peerIds) },
      select: ['id', 'userCode', 'name', 'nickname', 'mobile', 'avatar'],
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    // 6. 组装返回
    // - 排除自己（peer_id === userId）
    // - 过滤掉找不到 user 的脏数据
    // - isOnline 用 user.id 匹配 onlineIds
    const list = pagedPeers
      .map((peer) => {
        const u = userMap.get(peer.peer_id);
        if (!u) return null;
        if (peer.peer_id === userId) return null;
        return {
          peerId: u.id,
          peerName: u.name || u.nickname || u.userCode || '',
          peerAvatar: u.avatar || '',
          peerMobile: u.mobile || '',
          peerUserCode: u.userCode || '',
          lastContent: peer.last_content || '',
          lastMessageType: peer.last_type || 'NORMAL',
          lastTime: Number(peer.last_time) || 0,
          unread: parseInt(peer.unread || '0', 10),
          isOnline: onlineIds ? onlineIds.has(u.id) : false,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return { list, total, page, pageSize };
  }
}
