import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ChatGroup } from '../entities/chat-group.entity';
import { ChatGroupMember } from '../entities/chat-group-member.entity';
import { getTimeInt } from '@app/utils';
import { GroupChatRepository } from './group-chat.repository';

/**
 * 群聊服务：群/成员 CRUD + 群消息落库/历史/未读 + 群会话聚合
 * 群消息与单聊共用 64 张分片表，分片键为 groupId（见 getTableNameByGroupId）
 * 数据访问全部下沉到 GroupChatRepository。
 */
@Injectable()
export class GroupChatService {
  private readonly logger = new Logger(GroupChatService.name);

  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 GroupChatRepository
    private readonly groupChatRepository: GroupChatRepository,
  ) {}

  // ==================== 建表 / 加列（幂等，不依赖 synchronize） ====================

  ensureGroupTables() {
    return this.groupChatRepository.ensureGroupTables();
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
    return this.groupChatRepository.createGroupTx(
      cleanName,
      ownerId,
      avatar || '',
      memberIds,
    );
  }

  /** 我的群列表（含成员数） */
  async getMyGroups(userId: string) {
    const rows = await this.groupChatRepository.findMyGroups(userId);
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
    const group = await this.groupChatRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException('群不存在');
    }
    await this.assertMember(groupId, userId);

    const members =
      await this.groupChatRepository.findGroupMembersWithUser(groupId);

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
    const existing = await this.groupChatRepository.findMembersByIds(
      groupId,
      uniqueIds,
    );
    const existingIds = new Set(existing.map((m) => m.userId));
    const toAdd = uniqueIds.filter((id) => !existingIds.has(id));

    if (toAdd.length > 0) {
      const members = toAdd.map((userId) =>
        this.groupChatRepository.createMember({
          groupId,
          userId,
          role: 'member',
          lastReadTime: 0,
        }),
      );
      await this.groupChatRepository.saveMembers(members);
    }
    await this.touchGroup(group);
    return { added: toAdd.length, skipped: uniqueIds.length - toAdd.length };
  }

  async removeMember(
    groupId: string,
    operatorId: string,
    targetUserId: string,
  ) {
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
      operator.role === 'owner' ||
      (operator.role === 'admin' && target.role === 'member');
    if (!canRemove) {
      throw new ForbiddenException('权限不足');
    }

    await this.groupChatRepository.removeMemberEntity(target);
    await this.touchGroup(group);
    return { success: true };
  }

  async leaveGroup(groupId: string, userId: string) {
    const group = await this.getGroup(groupId);
    const member = await this.getMember(groupId, userId);
    if (!member) {
      throw new BadRequestException('你不在该群');
    }

    const members =
      await this.groupChatRepository.findMembersByGroupId(groupId);
    if (member.role === 'owner' && members.length > 1) {
      // 群主退出：转给最早加入的管理员或普通成员
      const successor =
        members.find((m) => m.id !== member.id && m.role === 'admin') ||
        members.find((m) => m.id !== member.id);
      if (successor) {
        successor.role = 'owner';
        await this.groupChatRepository.saveMember(successor);
        group.ownerId = successor.userId;
        await this.groupChatRepository.saveGroup(group);
      }
    }
    await this.groupChatRepository.removeMemberEntity(member);

    // 群主退出且无其他成员 → 解散群
    if (member.role === 'owner' && members.length <= 1) {
      await this.groupChatRepository.deleteMembersByGroupId(groupId);
      await this.groupChatRepository.deleteGroup(groupId);
    } else {
      await this.touchGroup(group);
    }
    return {
      success: true,
      disbanded: member.role === 'owner' && members.length <= 1,
    };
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
    await this.groupChatRepository.saveGroup(group);
    return group;
  }

  // ==================== 群消息（分片表） ====================

  saveGroupMessage(data: {
    groupId: string;
    sender: string;
    senderName: string;
    content: string;
    messageType?: string;
    audioUrl?: string;
    duration?: number;
  }) {
    return this.groupChatRepository.insertGroupMessage(data);
  }

  async getGroupHistory(
    groupId: string,
    userId: string,
    limit: number = 30,
    page: number = 1,
    beforeTime?: number,
  ) {
    await this.assertMember(groupId, userId);
    const offset = (page - 1) * limit;

    const total = await this.groupChatRepository.countGroupMessages(
      groupId,
      beforeTime,
    );
    const messages = await this.groupChatRepository.queryGroupMessages(
      groupId,
      limit,
      offset,
      beforeTime,
    );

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
    await this.groupChatRepository.saveMember(member);
  }

  async getGroupUnreadCount(userId: string, groupId: string): Promise<number> {
    const member = await this.getMember(groupId, userId);
    if (!member) return 0;
    return this.groupChatRepository.countGroupUnread(
      groupId,
      userId,
      member.lastReadTime,
    );
  }

  /** 群会话聚合：返回用户所在群的最近消息/未读数，供「最近会话」与单聊合并 */
  async getGroupConversations(userId: string) {
    const myRows =
      await this.groupChatRepository.findGroupConversationsRaw(userId);

    const list: any[] = [];
    for (const r of myRows) {
      const groupId = r.id;
      try {
        const lastRows =
          await this.groupChatRepository.findLastGroupMessage(groupId);
        const unread = await this.groupChatRepository.countGroupUnread(
          groupId,
          userId,
          r.last_read_time || 0,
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
          unread,
          isOnline: false,
        });
      } catch (e: any) {
        this.logger.warn(
          `getGroupConversations: group ${groupId} failed: ${e?.message}`,
        );
      }
    }
    return list;
  }

  // ==================== 内部工具 ====================

  async getGroup(groupId: string): Promise<ChatGroup> {
    const group = await this.groupChatRepository.findGroupById(groupId);
    if (!group) throw new NotFoundException('群不存在');
    return group;
  }

  async getMember(
    groupId: string,
    userId: string,
  ): Promise<ChatGroupMember | null> {
    return this.groupChatRepository.findMember(groupId, userId);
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
    const members =
      await this.groupChatRepository.findMembersByGroupId(groupId);
    return members.map((m) => m.userId);
  }

  /** 群内显示名：成员昵称优先，回退用户 name/nickname */
  async getMemberDisplayName(groupId: string, userId: string): Promise<string> {
    const member = await this.getMember(groupId, userId);
    if (member?.nickname) return member.nickname;
    const user = await this.groupChatRepository.findUserNameById(userId);
    return user?.name || user?.nickname || user?.userCode || userId;
  }

  private async touchGroup(group: ChatGroup) {
    group.updateTime = getTimeInt();
    await this.groupChatRepository.saveGroup(group);
  }
}
