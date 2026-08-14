import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ChatGroup } from '../entities/chat-group.entity';
import { ChatGroupMember, GroupRole } from '../entities/chat-group-member.entity';
import { getTableNameByGroupId, CHAT_TABLE_COUNT } from '../utils/chat-session.util';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';

/**
 * 群聊服务：群/成员 CRUD + 群消息落库/历史/未读 + 群会话聚合
 * 群消息与单聊共用 64 张分片表，分片键为 groupId（见 getTableNameByGroupId）
 */
@Injectable()
export class GroupChatService {
  private readonly logger = new Logger(GroupChatService.name);

  constructor(
    @InjectRepository(ChatGroup)
    private readonly groupRepository: Repository<ChatGroup>,
    @InjectRepository(ChatGroupMember)
    private readonly memberRepository: Repository<ChatGroupMember>,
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
    this.logger.log('Ensured group chat tables (chat_group / chat_group_member)');

    await this.ensureGroupColumns();
  }

  /** 幂等补齐 chat_type / group_id 两列（模板表 + 64 分片表） */
  private async ensureGroupColumns() {
    const tables = [
      'chat_messages',
      ...Array.from({ length: CHAT_TABLE_COUNT }, (_, i) => `chat_messages_${i}`),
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
          this.logger.warn(`[ensureGroupColumns] ${t}.${col} failed: ${e?.message}`);
        }
      }
    }
  }

  // ==================== 群 / 成员 CRUD ====================

  async createGroup(
    ownerId: string,
    name: string,
    memberIds: string[] = [],
    avatar?: string,
  ) {
    const cleanName = (name || '').trim();
    if (!cleanName) {
      throw new BadRequestException('群名不能为空');
    }
    if (!ownerId) {
      throw new BadRequestException('创建人缺失');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const group = queryRunner.manager.create(ChatGroup, {
        name: cleanName,
        avatar: avatar || '',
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
      const uniqueIds = Array.from(new Set(memberIds.filter((id) => id && id !== ownerId)));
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

  /** 我的群列表（含成员数） */
  async getMyGroups(userId: string) {
    const rows = await this.dataSource.query(
      `SELECT g.id, g.group_name, g.avatar, g.owner_id, g.announcement, g.create_time, g.update_time,
              m.role, m.nickname, m.last_read_time,
              (SELECT COUNT(*) FROM chat_group_member mm WHERE mm.group_id = g.id) AS member_count
       FROM chat_group_member m
       JOIN chat_group g ON m.group_id = g.id
       WHERE m.user_id = ?
       ORDER BY g.update_time DESC`,
      [userId],
    );
    return rows.map((r: any) => ({
      groupId: r.id,
      name: r.group_name,
      avatar: r.avatar || '',
      ownerId: r.owner_id,
      announcement: r.announcement || '',
      role: r.role,
      nickname: r.nickname || '',
      memberCount: parseInt(r.member_count, 10) || 0,
      createTime: r.create_time,
      updateTime: r.update_time,
    }));
  }

  /** 群详情 + 成员（含用户信息） */
  async getGroupDetail(groupId: string, userId: string) {
    const group = await this.groupRepository.findOneBy({ id: groupId });
    if (!group) {
      throw new NotFoundException('群不存在');
    }
    await this.assertMember(groupId, userId);

    const members = await this.dataSource.query(
      `SELECT m.id, m.group_id, m.user_id, m.role, m.nickname, m.joined_time,
              u.user_code, u.name, u.nickname AS user_nickname, u.avatar, u.mobile
       FROM chat_group_member m
       JOIN user u ON m.user_id = u.id
       WHERE m.group_id = ?
       ORDER BY m.joined_time ASC`,
      [groupId],
    );

    return {
      group: {
        groupId: group.id,
        name: group.name,
        avatar: group.avatar || '',
        ownerId: group.ownerId,
        announcement: group.announcement || '',
        createTime: group.createTime,
      },
      members: members.map((m: any) => ({
        id: m.id,
        userId: m.user_id,
        role: m.role,
        nickname: m.nickname || '',
        displayName: m.nickname || m.name || m.user_nickname || m.user_code,
        userCode: m.user_code,
        avatar: m.avatar || '',
        mobile: m.mobile || '',
        joinedTime: m.joined_time,
      })),
    };
  }

  async addMembers(groupId: string, operatorId: string, userIds: string[]) {
    await this.assertMember(groupId, operatorId);
    const group = await this.getGroup(groupId);

    const uniqueIds = Array.from(new Set(userIds.filter((id) => id)));
    const existing = await this.memberRepository.find({
      where: { groupId, userId: In(uniqueIds) },
    });
    const existingIds = new Set(existing.map((m) => m.userId));
    const toAdd = uniqueIds.filter((id) => !existingIds.has(id));

    if (toAdd.length > 0) {
      const members = toAdd.map((userId) =>
        this.memberRepository.create({ groupId, userId, role: 'member', lastReadTime: 0 }),
      );
      await this.memberRepository.save(members);
    }
    await this.touchGroup(group);
    return { added: toAdd.length, skipped: uniqueIds.length - toAdd.length };
  }

  async removeMember(groupId: string, operatorId: string, targetUserId: string) {
    const group = await this.getGroup(groupId);
    const operator = await this.getMember(groupId, operatorId);
    if (!operator) {
      throw new ForbiddenException('你不在该群');
    }

    const target = await this.getMember(groupId, targetUserId);
    if (!target) {
      throw new NotFoundException('目标成员不存在');
    }
    if (target.role === 'owner') {
      throw new ForbiddenException('不能移除群主');
    }
    // 只有群主能移除管理员；管理员可移除普通成员
    const canRemove =
      operator.role === 'owner' || (operator.role === 'admin' && target.role === 'member');
    if (!canRemove) {
      throw new ForbiddenException('权限不足');
    }

    await this.memberRepository.remove(target);
    await this.touchGroup(group);
    return { success: true };
  }

  async leaveGroup(groupId: string, userId: string) {
    const group = await this.getGroup(groupId);
    const member = await this.getMember(groupId, userId);
    if (!member) {
      throw new BadRequestException('你不在该群');
    }

    const members = await this.memberRepository.find({ where: { groupId } });
    if (member.role === 'owner' && members.length > 1) {
      // 群主退出：转给最早加入的管理员或普通成员
      const successor =
        members.find((m) => m.id !== member.id && m.role === 'admin') ||
        members.find((m) => m.id !== member.id);
      if (successor) {
        successor.role = 'owner';
        await this.memberRepository.save(successor);
        group.ownerId = successor.userId;
        await this.groupRepository.save(group);
      }
    }
    await this.memberRepository.remove(member);

    // 群主退出且无其他成员 → 解散群
    if (member.role === 'owner' && members.length <= 1) {
      await this.memberRepository.delete({ groupId });
      await this.groupRepository.delete({ id: groupId });
    } else {
      await this.touchGroup(group);
    }
    return { success: true, disbanded: member.role === 'owner' && members.length <= 1 };
  }

  async updateGroup(
    groupId: string,
    operatorId: string,
    dto: { name?: string; avatar?: string; announcement?: string },
  ) {
    const group = await this.getGroup(groupId);
    const operator = await this.getMember(groupId, operatorId);
    if (!operator || (operator.role !== 'owner' && operator.role !== 'admin')) {
      throw new ForbiddenException('只有群主或管理员可修改群信息');
    }
    if (dto.name !== undefined) {
      const clean = (dto.name || '').trim();
      if (!clean) throw new BadRequestException('群名不能为空');
      group.name = clean;
    }
    if (dto.avatar !== undefined) group.avatar = dto.avatar;
    if (dto.announcement !== undefined) group.announcement = dto.announcement;
    await this.groupRepository.save(group);
    return group;
  }

  // ==================== 群消息（分片表） ====================

  async saveGroupMessage(data: {
    groupId: string;
    sender: string;
    senderName: string;
    content: string;
    messageType?: string;
    audioUrl?: string;
    duration?: number;
  }) {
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
    return { id, sender: data.sender, senderName: data.senderName, createTime: now };
  }

  async getGroupHistory(
    groupId: string,
    userId: string,
    limit: number = 30,
    page: number = 1,
    beforeTime?: number,
  ) {
    await this.assertMember(groupId, userId);
    const tableName = getTableNameByGroupId(groupId);
    const offset = (page - 1) * limit;

    let countQuery = `SELECT COUNT(*) AS total FROM \`${tableName}\` WHERE group_id = ?`;
    const countParams: any[] = [groupId];
    if (beforeTime !== undefined) {
      countQuery += ' AND create_time < ?';
      countParams.push(beforeTime);
    }
    const countResult = await this.dataSource.query(countQuery, countParams);
    const total = parseInt(countResult[0]?.total || '0', 10);

    let query = `SELECT * FROM \`${tableName}\` WHERE group_id = ?`;
    const params: any[] = [groupId];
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
        senderName: msg.sender_name,
        receiver: msg.receiver,
        groupId: msg.group_id,
        content: msg.content,
        messageType: msg.message_type,
        audioUrl: msg.audio_url,
        duration: msg.duration,
        createTime: msg.create_time,
      })),
    };
  }

  // ==================== 群已读 / 未读 ====================

  async markGroupRead(groupId: string, userId: string) {
    const member = await this.getMember(groupId, userId);
    if (!member) return;
    member.lastReadTime = getTimeInt();
    await this.memberRepository.save(member);
  }

  async getGroupUnreadCount(userId: string, groupId: string): Promise<number> {
    const member = await this.getMember(groupId, userId);
    if (!member) return 0;
    const tableName = getTableNameByGroupId(groupId);
    const rows = await this.dataSource.query(
      `SELECT COUNT(*) AS c FROM \`${tableName}\`
       WHERE group_id = ? AND sender != ? AND create_time > ?`,
      [groupId, userId, member.lastReadTime],
    );
    return parseInt(rows[0]?.c || '0', 10);
  }

  /** 群会话聚合：返回用户所在群的最近消息/未读数，供「最近会话」与单聊合并 */
  async getGroupConversations(userId: string, onlineIds?: Set<string>) {
    const myRows = await this.dataSource.query(
      `SELECT g.id, g.group_name, g.avatar, g.owner_id, g.update_time, m.last_read_time,
              (SELECT COUNT(*) FROM chat_group_member mm WHERE mm.group_id = g.id) AS member_count
       FROM chat_group_member m
       JOIN chat_group g ON m.group_id = g.id
       WHERE m.user_id = ?`,
      [userId],
    );

    const list: any[] = [];
    for (const r of myRows) {
      const groupId = r.id;
      const tableName = getTableNameByGroupId(groupId);
      try {
        const lastRows = await this.dataSource.query(
          `SELECT content, message_type, create_time FROM \`${tableName}\`
           WHERE group_id = ? ORDER BY create_time DESC LIMIT 1`,
          [groupId],
        );
        const unreadRows = await this.dataSource.query(
          `SELECT COUNT(*) AS c FROM \`${tableName}\`
           WHERE group_id = ? AND sender != ? AND create_time > ?`,
          [groupId, userId, r.last_read_time || 0],
        );
        const last = lastRows[0];
        list.push({
          chatType: 'group',
          peerId: groupId,
          peerName: r.group_name,
          peerAvatar: r.avatar || '',
          peerMobile: '',
          peerUserCode: '',
          memberCount: parseInt(r.member_count, 10) || 0,
          lastContent: last?.content || '',
          lastMessageType: last?.message_type || 'text',
          lastTime: Number(last?.create_time) || 0,
          unread: parseInt(unreadRows[0]?.c || '0', 10),
          isOnline: false,
        });
      } catch (e: any) {
        this.logger.warn(`getGroupConversations: group ${groupId} failed: ${e?.message}`);
      }
    }
    return list;
  }

  // ==================== 内部工具 ====================

  async getGroup(groupId: string): Promise<ChatGroup> {
    const group = await this.groupRepository.findOneBy({ id: groupId });
    if (!group) throw new NotFoundException('群不存在');
    return group;
  }

  async getMember(groupId: string, userId: string): Promise<ChatGroupMember | null> {
    return this.memberRepository.findOneBy({ groupId, userId });
  }

  async isMember(groupId: string, userId: string): Promise<boolean> {
    const member = await this.getMember(groupId, userId);
    return !!member;
  }

  async assertMember(groupId: string, userId: string) {
    if (!(await this.isMember(groupId, userId))) {
      throw new ForbiddenException('你不是该群成员');
    }
  }

  /** 群成员 userId 列表（供网关广播） */
  async getMemberIds(groupId: string): Promise<string[]> {
    const members = await this.memberRepository.find({ where: { groupId } });
    return members.map((m) => m.userId);
  }

  /** 群内显示名：成员昵称优先，回退用户 name/nickname */
  async getMemberDisplayName(groupId: string, userId: string): Promise<string> {
    const member = await this.getMember(groupId, userId);
    if (member?.nickname) return member.nickname;
    const user = await this.dataSource.getRepository(User).findOneBy({ id: userId });
    return user?.name || user?.nickname || user?.userCode || userId;
  }

  private async touchGroup(group: ChatGroup) {
    group.updateTime = getTimeInt();
    await this.groupRepository.save(group);
  }
}
