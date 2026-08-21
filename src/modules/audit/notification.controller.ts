// src/modules/audit/notification.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { NotificationService } from './services/notification.service';

@ApiTags('审核通知')
@ApiBearerAuth()
@Controller('/api/audit/notification')
@UseGuards(AuthGuard('jwt'))
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('/list')
  @ApiOperation({ summary: '获取通知列表' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1, description: '页码（默认 1）' })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 20, description: '每页条数（默认 20）' })
  async getNotifications(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.notificationService.getNotifications(
      req.user.id,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }

  @Post('/read/:id')
  @ApiOperation({ summary: '标记通知已读' })
  @ApiParam({ name: 'id', type: String, description: '通知ID' })
  async markAsRead(@Param('id') id: string, @Req() req: any) {
    return this.notificationService.markAsRead(id, req.user.id);
  }

  @Post('/read-all')
  @ApiOperation({ summary: '全部标记已读' })
  async markAllAsRead(@Req() req: any) {
    return this.notificationService.markAllAsRead(req.user.id);
  }

  @Get('/unread-count')
  @ApiOperation({ summary: '获取未读通知数量' })
  async getUnreadCount(@Req() req: any) {
    return this.notificationService.getUnreadCount(req.user.id);
  }
}
