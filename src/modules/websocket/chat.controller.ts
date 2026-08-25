import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { MessageService } from './services/message.service';
import { GroupChatService } from './services/group.service';
import { WebSocketGatewayService } from './websocket.gateway';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';

/**
 * 聊天相关 REST 接口
 * - /api/chat/recent-conversations  最近会话列表（单聊 + 群聊合并，跨端共用）
 * - /api/chat/mark-read            批量标记单聊会话未读消息为已读
 * - /api/chat/group/*              群聊 CRUD / 历史 / 已读
 *
 * 实时收发仍走 WebSocket Gateway，这里只补"会话列表/群管理/历史"等适合 REST 的接口。
 */
@ApiTags('聊天')
@ApiBearerAuth()
@Controller('/api/chat')
export class ChatController {
  constructor(
    private readonly messageService: MessageService,
    private readonly groupChatService: GroupChatService,
    private readonly webSocketGateway: WebSocketGatewayService,
  ) {}

  /**
   * 最近会话列表（单聊 + 群聊合并）
   * 按 max(create_time) DESC 排序，跨端共用（Flutter 消息 tab、PC ChatWindow 最近会话 tab）
   */
  @Get('/recent-conversations')
  @ApiOperation({ summary: '最近会话列表（单聊+群聊）' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 20 })
  async recentConversations(
    @CurrentUserId() userId: string,
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
  ) {
    const p = parseInt(page, 10) || 1;
    const ps = parseInt(pageSize, 10) || 20;

    // 收集在线用户 id，传给 service 标记 isOnline（避免 service 层循环依赖 gateway）
    const onlineIds = new Set<string>(
      this.webSocketGateway
        .getOnlineUsers()
        .map((u) => String(u.id))
        .filter(Boolean),
    );

    // 单聊会话（内部已分页，这里取大 pageSize 拉全量再与群聊合并）
    const [singleRes, groupList] = await Promise.all([
      this.messageService.getRecentConversations(userId, 1, 10000, onlineIds),
      this.groupChatService.getGroupConversations(userId),
    ]);

    const singleList = (singleRes.list || []).map((it) => ({
      ...it,
      chatType: 'single',
    }));
    const merged = [...singleList, ...groupList].sort(
      (a, b) => (Number(b.lastTime) || 0) - (Number(a.lastTime) || 0),
    );

    const total = merged.length;
    const start = (p - 1) * ps;
    return {
      list: merged.slice(start, start + ps),
      total,
      page: p,
      pageSize: ps,
    };
  }

  /**
   * 批量标记一个单聊会话的未读消息为已读
   */
  @Post('/mark-read')
  @ApiOperation({ summary: '批量标记单聊会话未读消息为已读' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['peerId'],
      properties: {
        peerId: { type: 'string', description: '单聊对端用户 ID' },
      },
    },
  })
  async markRead(
    @Body() body: { peerId: string },
    @CurrentUserId() userId: string,
  ) {
    await this.messageService.markConversationRead(
      userId,
      String(body.peerId || ''),
    );
    return { success: true };
  }

  // ==================== 群聊 CRUD ====================

  @Post('/group')
  @ApiOperation({ summary: '创建群聊' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', description: '群名称' },
        memberIds: {
          type: 'array',
          items: { type: 'string' },
          description: '初始群成员用户 ID 列表',
        },
        avatar: { type: 'string', description: '群头像 URL' },
      },
    },
  })
  async createGroup(
    @Body() body: { name: string; memberIds?: string[]; avatar?: string },
    @CurrentUserId() userId: string,
  ) {
    const group = await this.groupChatService.createGroup(
      userId,
      body.name,
      body.memberIds || [],
      body.avatar,
    );
    return { groupId: group.id, name: group.name, avatar: group.avatar };
  }

  @Get('/groups')
  @ApiOperation({ summary: '我的群聊列表' })
  async myGroups(@CurrentUserId() userId: string) {
    return this.groupChatService.getMyGroups(userId);
  }

  @Get('/group/:groupId')
  @ApiOperation({ summary: '群详情 + 成员' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  async groupDetail(
    @Param('groupId') groupId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.groupChatService.getGroupDetail(groupId, userId);
  }

  @Post('/group/:groupId/members')
  @ApiOperation({ summary: '拉人入群' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userIds'],
      properties: {
        userIds: {
          type: 'array',
          items: { type: 'string' },
          description: '要拉入群的用户 ID 列表',
        },
      },
    },
  })
  async addMembers(
    @Param('groupId') groupId: string,
    @Body() body: { userIds: string[] },
    @CurrentUserId() userId: string,
  ) {
    return this.groupChatService.addMembers(
      groupId,
      userId,
      body.userIds || [],
    );
  }

  @Delete('/group/:groupId/members/:userId')
  @ApiOperation({ summary: '移出群成员' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  @ApiParam({
    name: 'userId',
    type: String,
    description: '被移出成员的用户 ID',
  })
  async removeMember(
    @Param('groupId') groupId: string,
    @Param('userId') userId: string,
    @CurrentUserId() operatorId: string,
  ) {
    return this.groupChatService.removeMember(groupId, operatorId, userId);
  }

  @Post('/group/:groupId/leave')
  @ApiOperation({ summary: '退出群聊' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  async leaveGroup(
    @Param('groupId') groupId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.groupChatService.leaveGroup(groupId, userId);
  }

  @Put('/group/:groupId')
  @ApiOperation({ summary: '修改群信息' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '群名称' },
        avatar: { type: 'string', description: '群头像 URL' },
        announcement: { type: 'string', description: '群公告' },
      },
    },
  })
  async updateGroup(
    @Param('groupId') groupId: string,
    @Body() body: { name?: string; avatar?: string; announcement?: string },
    @CurrentUserId() userId: string,
  ) {
    return this.groupChatService.updateGroup(groupId, userId, body);
  }

  @Get('/group/:groupId/history')
  @ApiOperation({ summary: '群聊历史（分页）' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 30 })
  @ApiQuery({ name: 'beforeTime', required: false, type: Number })
  async groupHistory(
    @Param('groupId') groupId: string,
    @CurrentUserId() userId: string,
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '30',
    @Query('beforeTime') beforeTime?: string,
  ) {
    return this.groupChatService.getGroupHistory(
      groupId,
      userId,
      parseInt(pageSize, 10) || 30,
      parseInt(page, 10) || 1,
      beforeTime !== undefined ? parseInt(beforeTime, 10) : undefined,
    );
  }

  @Post('/group/:groupId/read')
  @ApiOperation({ summary: '标记群聊已读' })
  @ApiParam({ name: 'groupId', type: String, description: '群 ID' })
  async markGroupRead(
    @Param('groupId') groupId: string,
    @CurrentUserId() userId: string,
  ) {
    await this.groupChatService.markGroupRead(groupId, userId);
    return { success: true };
  }
}
