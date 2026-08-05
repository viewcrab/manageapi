import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { MessageService } from './services/message.service';
import { WebSocketGatewayService } from './websocket.gateway';

/**
 * 聊天相关 REST 接口
 * - /api/chat/recent-conversations  最近对话人列表（跨端共用）
 * - /api/chat/mark-read            批量标记会话未读消息为已读
 *
 * 实时收发仍走 WebSocket Gateway，这里只补"会话列表"等适合 REST 的查询接口。
 */
@ApiTags('聊天')
@ApiBearerAuth()
@Controller('/api/chat')
@UseGuards(AuthGuard('jwt'))
export class ChatController {
  constructor(
    private readonly messageService: MessageService,
    private readonly webSocketGateway: WebSocketGatewayService,
  ) {}

  /**
   * 最近对话人列表
   * 按 max(create_time) DESC 排序，跨端共用（Flutter 消息 tab、PC ChatWindow 最近会话 tab）
   */
  @Get('/recent-conversations')
  @ApiOperation({ summary: '最近对话人列表' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 20 })
  async recentConversations(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
    @Req() req: ReqContext,
  ) {
    // 收集在线用户 id，传给 service 标记 isOnline（避免 service 层循环依赖 gateway）
    const onlineIds = new Set<string>(
      this.webSocketGateway
        .getOnlineUsers()
        .map((u) => String(u.id))
        .filter(Boolean),
    );

    return this.messageService.getRecentConversations(
      req.user.id,
      parseInt(page, 10) || 1,
      parseInt(pageSize, 10) || 20,
      onlineIds,
    );
  }

  /**
   * 批量标记一个会话的未读消息为已读
   * 用于：进入聊天页时清空未读数
   */
  @Post('/mark-read')
  @ApiOperation({ summary: '批量标记会话未读消息为已读' })
  async markRead(
    @Body() body: { peerId: string },
    @Req() req: ReqContext,
  ) {
    await this.messageService.markConversationRead(
      req.user.id,
      String(body.peerId || ''),
    );
    return { success: true };
  }
}
