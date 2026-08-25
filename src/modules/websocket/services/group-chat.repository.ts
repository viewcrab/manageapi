// group-chat.repository.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository, DeepPartial } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ChatGroup } from '../entities/chat-group.entity';
import { ChatGroupMember } from '../entities/chat-group-member.entity';
import {
  getTableNameByGroupId,
  CHAT_TABLE_COUNT,
} from '../utils/chat-session.util';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';

/**
 * 群聊仓储层：封装 ChatGroup / ChatGroupMember 的数据访问、
 * 建表/加列、群消息分片表 raw SQL 与建群事务。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class GroupChatRepository {
  private readonly logger = new Logger(GroupChatRepository.name);

  constructor(
    @InjectRepository(ChatGroup)
    private readonly groupRepo: Repository<ChatGroup>,
    @InjectRepository(ChatGroupMember)
    private readonly memberRepo: Repository<ChatGroupMember>,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== 建表 / 加列（幂等，不依赖 synchronize） ====================

  async ensureGroupTables() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`chat_group\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`group_name\` VARCHAR(100) NOT NULL,
        \`avatar\` TEXT NULL,
        \`owner_id\` VARCHAR(32) NOT NULL,
        \`announcement\` TEXT NULL,
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`chat_group_member\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`group_id\` VARCHAR(32) NOT NULL,
        \`user_id\` VARCHAR(32) NOT NULL,
        \`role\` VARCHAR(10) NOT NULL DEFAULT 'member',
        \`nickname\` VARCHAR(100) NULL,
        \`last_read_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`joined_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uk_group_user\` (\`group_id\`, \`user_id\`),
        KEY \`idx_user\` (\`user_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    this.logger.log(
      'Ensured group chat tables (chat_group / chat_group_member)',
    );

    await this.ensureGroupColumns();
  }

  /** 幂等补齐 chat_type / group_id 两列（模板表 + 64 分片表） */
  private async ensureGroupColumns() {
    const tables = [
      'chat_messages',
      ...Array.from(
        { length: CHAT_TABLE_COUNT },
        (_, i) => `chat_messages_${i}`,
      ),
    ];
    const cols: Array<[string, string]> = [
      ['chat_type', "VARCHAR(10) NOT NULL DEFAULT 'SINGLE'"],
      ['group_id', 'VARCHAR(32) NULL'],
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
            this.logger.log(`[ensureGroupColumns] ${t}.${col} added`);
          }
        } catch (e: any) {
          this.logger.warn(
            `[ensureGroupColumns] ${t}.${col} failed: ${e?.message}`,
          );
        }
      }
    }
  }

  // ==================== 群 / 成员 CRUD ====================

  /** 建群事务：建群 + 群主入群 + 其余成员批量入群 */
  async createGroupTx(
    cleanName: string,
    ownerId: string,
    avatar: string,
    memberIds: string[],
  ): Promise<ChatGroup> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const group = queryRunner.manager.create(ChatGroup, {
        name: cleanName,
        avatar,
        ownerId,
        announcement: '',
      });
      const savedGroup = await queryRunner.manager.save(group);

      const now = getTimeInt();
      // 群主入群
      await queryRunner.manager.save(
        queryRunner.manager.create(ChatGroupMember, {
          groupId: savedGroup.id,
          userId: ownerId,
          role: 'owner',
          lastReadTime: now,
        }),
      );
      // 其余成员（去重、排除群主）
      const uniqueIds = Array.from(
        new Set(memberIds.filter((id) => id && id !== ownerId)),
      );
      if (uniqueIds.length > 0) {
        const members = uniqueIds.map((userId) =>
          queryRunner.manager.create(ChatGroupMember, {
            groupId: savedGroup.id,
            userId,
            role: 'member',
            lastReadTime: 0,
          }),
        );
        await queryRunner.manager.save(members);
      }
      await queryRunner.commitTransaction();
      return savedGroup;
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }
  }

  findGroupById(id: string): Promise<ChatGroup | null> {
    return this.groupRepo.findOneBy({ id });
  }

  saveGroup(group: ChatGroup): Promise<ChatGroup> {
    return this.groupRepo.save(group);
  }

  deleteGroup(id: string) {
    return this.groupRepo.delete({ id });
  }

  findMember(groupId: string, userId: string): Promise<ChatGroupMember | null> {
    return this.memberRepo.findOneBy({ groupId, userId });
  }

  findMembersByGroupId(groupId: string): Promise<ChatGroupMember[]> {
    return this.memberRepo.find({ where: { groupId } });
  }

  /** 批量查已存在成员（去重加人用） */
  findMembersByIds(
    groupId: string,
    userIds: string[],
  ): Promise<ChatGroupMember[]> {
    if (userIds.length === 0) return Promise.resolve([]);
    return this.memberRepo.find({
      where: { groupId, userId: In(userIds) },
    });
  }

  createMember(partial: DeepPartial<ChatGroupMember>): ChatGroupMember {
    return this.memberRepo.create(partial);
  }

  saveMembers(members: ChatGroupMember[]): Promise<ChatGroupMember[]> {
    return this.memberRepo.save(members);
  }

  saveMember(member: ChatGroupMember): Promise<ChatGroupMember> {
    return this.memberRepo.save(member);
  }

  removeMemberEntity(member: ChatGroupMember): Promise<ChatGroupMember> {
    return this.memberRepo.remove(member);
  }

  deleteMembersByGroupId(groupId: string) {
    return this.memberRepo.delete({ groupId });
  }

  // ==================== 群会话聚合 raw 查询 ====================

  /** 我的群列表（含成员数） */
  findMyGroups(userId: string): Promise<any[]> {
    return this.dataSource.query(
      `SELECT g.id, g.group_name, g.avatar, g.owner_id, g.announcement, g.create_time, g.update_time,
              m.role, m.nickname, m.last_read_time,
              (SELECT COUNT(*) FROM chat_group_member mm WHERE mm.group_id = g.id) AS member_count
       FROM chat_group_member m
       JOIN chat_group g ON m.group_id = g.id
       WHERE m.user_id = ?
       ORDER BY g.update_time DESC`,
      [userId],
    );
  }

  /** 群成员（内联用户信息） */
  findGroupMembersWithUser(groupId: string): Promise<any[]> {
    return this.dataSource.query(
      `SELECT m.id, m.group_id, m.user_id, m.role, m.nickname, m.joined_time,
              u.user_code, u.name, u.nickname AS user_nickname, u.avatar, u.mobile
       FROM chat_group_member m
       JOIN user u ON m.user_id = u.id
       WHERE m.group_id = ?
       ORDER BY m.joined_time ASC`,
      [groupId],
    );
  }

  /** 用户昵称兜底查询（群内显示名） */
  findUserNameById(userId: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOneBy({ id: userId });
  }

  // ==================== 群消息（分片表） ====================

  async insertGroupMessage(data: {
    groupId: string;
    sender: string;
    senderName: string;
    content: string;
    messageType?: string;
    audioUrl?: string;
    duration?: number;
  }): Promise<{
    id: string;
    sender: string;
    senderName: string;
    createTime: number;
  }> {
    const tableName = getTableNameByGroupId(data.groupId);
    const id = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    await this.dataSource.query(
      `INSERT INTO \`${tableName}\`
         (id, sender, sender_name, receiver, receiver_name, content, isRead, message_type, chat_type, group_id, create_time, update_time, audio_url, duration)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.sender,
        data.senderName,
        data.groupId,
        '', // receiver_name 群聊无需
        data.content,
        false,
        data.messageType || 'text',
        'GROUP',
        data.groupId,
        now,
        now,
        data.audioUrl ?? null,
        data.duration ?? null,
      ],
    );
    return {
      id,
      sender: data.sender,
      senderName: data.senderName,
      createTime: now,
    };
  }

  /** 群消息总数（分页/未读共用） */
  async countGroupMessages(
    groupId: string,
    beforeTime?: number,
  ): Promise<number> {
    const tableName = getTableNameByGroupId(groupId);
    let countQuery = `SELECT COUNT(*) AS total FROM \`${tableName}\` WHERE group_id = ?`;
    const countParams: any[] = [groupId];
    if (beforeTime !== undefined) {
      countQuery += ' AND create_time < ?';
      countParams.push(beforeTime);
    }
    const countResult = await this.dataSource.query(countQuery, countParams);
    return parseInt(countResult[0]?.total || '0', 10);
  }

  /** 群消息分页查询（create_time 降序） */
  async queryGroupMessages(
    groupId: string,
    limit: number,
    offset: number,
    beforeTime?: number,
  ): Promise<any[]> {
    const tableName = getTableNameByGroupId(groupId);
    let query = `SELECT * FROM \`${tableName}\` WHERE group_id = ?`;
    const params: any[] = [groupId];
    if (beforeTime !== undefined) {
      query += ' AND create_time < ?';
      params.push(beforeTime);
    }
    query += ' ORDER BY create_time DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    return this.dataSource.query(query, params);
  }

  /** 群未读消息数 */
  async countGroupUnread(
    groupId: string,
    userId: string,
    lastReadTime: number,
  ): Promise<number> {
    const tableName = getTableNameByGroupId(groupId);
    const rows = await this.dataSource.query(
      `SELECT COUNT(*) AS c FROM \`${tableName}\`
       WHERE group_id = ? AND sender != ? AND create_time > ?`,
      [groupId, userId, lastReadTime],
    );
    return parseInt(rows[0]?.c || '0', 10);
  }

  /** 群最近一条消息（会话聚合用） */
  findLastGroupMessage(groupId: string): Promise<any[]> {
    const tableName = getTableNameByGroupId(groupId);
    return this.dataSource.query(
      `SELECT content, message_type, create_time FROM \`${tableName}\`
       WHERE group_id = ? ORDER BY create_time DESC LIMIT 1`,
      [groupId],
    );
  }

  /** 群会话聚合基础行（我加入的群 + 成员数 + 已读时间） */
  findGroupConversationsRaw(userId: string): Promise<any[]> {
    return this.dataSource.query(
      `SELECT g.id, g.group_name, g.avatar, g.owner_id, g.update_time, m.last_read_time,
              (SELECT COUNT(*) FROM chat_group_member mm WHERE mm.group_id = g.id) AS member_count
       FROM chat_group_member m
       JOIN chat_group g ON m.group_id = g.id
       WHERE m.user_id = ?`,
      [userId],
    );
  }
}
