// src/modules/audit/notification.controller.ts
import { Controller, Get, Post, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { NotificationService } from './services/notification.service';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';

@ApiTags('审核通知')
@ApiBearerAuth()
@Controller('/api/audit/notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('/list')
  @ApiOperation({ summary: '获取通知列表' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: '页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    example: 20,
    description: '每页条数（默认 20）',
  })
  async getNotifications(
    @CurrentUserId() userId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.notificationService.getNotifications(
      userId,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }

  @Post('/read/:id')
  @ApiOperation({ summary: '标记通知已读' })
  @ApiParam({ name: 'id', type: String, description: '通知ID' })
  async markAsRead(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.notificationService.markAsRead(id, userId);
  }

  @Post('/read-all')
  @ApiOperation({ summary: '全部标记已读' })
  async markAllAsRead(@CurrentUserId() userId: string) {
    return this.notificationService.markAllAsRead(userId);
  }

  @Get('/unread-count')
  @ApiOperation({ summary: '获取未读通知数量' })
  async getUnreadCount(@CurrentUserId() userId: string) {
    return this.notificationService.getUnreadCount(userId);
  }
}
