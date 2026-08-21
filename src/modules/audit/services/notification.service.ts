// src/modules/audit/services/notification.service.ts
import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditNotification } from '../entities/audit-notification.entity';
import { AuditInstance } from '../entities/audit-instance.entity';
import { NotificationType } from '../enums';
import { getTimeInt } from '@app/utils';
import { WebSocketGatewayService } from '../../websocket/websocket.gateway';
import { JPushService } from './jpush.service';
import Redis from 'ioredis';

export interface SendNotificationDto {
  receiverId: string;
  type: NotificationType;
  title: string;
  content: string;
  instanceId: string;
  nodeInstanceId?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(AuditNotification)
    private notificationRepo: Repository<AuditNotification>,
    @InjectRepository(AuditInstance)
    private instanceRepo: Repository<AuditInstance>,
    private webSocketGateway: WebSocketGatewayService,
    private jpushService: JPushService,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async sendNotification(dto: SendNotificationDto): Promise<AuditNotification> {
    // 1. 创建通知记录
    const notification = this.notificationRepo.create({
      instanceId: dto.instanceId,
      nodeInstanceId: dto.nodeInstanceId,
      receiverId: dto.receiverId,
      type: dto.type,
      title: dto.title,
      content: dto.content,
      isRead: 'N',
      pushStatus: 0,
      createTime: getTimeInt(),
    });
    const saved = await this.notificationRepo.save(notification);

    // 2. 异步推送（不阻塞主流程）
    this.pushNotificationAsync(saved).catch((error) => {
      this.logger.error(`异步推送失败: ${error.message}`);
    });

    return saved;
  }

  private async pushNotificationAsync(notification: AuditNotification): Promise<void> {
    try {
      // 检查用户在线状态
      const isOnline = await this.checkUserOnline(notification.receiverId);

      if (isOnline) {
        // WebSocket推送
        const sent = this.webSocketGateway.sendToUser(notification.receiverId, 'audit_notification', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          content: notification.content,
          instanceId: notification.instanceId,
          nodeInstanceId: notification.nodeInstanceId,
          createTime: notification.createTime,
          isRead: notification.isRead,
        });

        if (sent) {
          await this.updatePushStatus(notification.id, 1);
          this.logger.debug(`WebSocket推送成功: ${notification.receiverId}`);
        } else {
          // 用户在线但无活跃连接，走极光推送
          await this.sendJPush(notification);
        }
      } else {
        // 离线，走极光推送
        await this.sendJPush(notification);
      }
    } catch (error) {
      this.logger.error(`推送失败: ${error.message}`);
      await this.updatePushStatus(notification.id, 2);
    }
  }

  private async checkUserOnline(userId: string): Promise<boolean> {
    try {
      // 从Redis获取在线用户列表
      const onlineUsers = await this.redis.smembers('online_users');
      return onlineUsers.includes(userId);
    } catch (error) {
      this.logger.warn(`检查在线状态失败: ${error.message}`);
      return false;
    }
  }

  private async sendJPush(notification: AuditNotification): Promise<void> {
    try {
      // 获取实例信息，构建跳转链接
      const instance = await this.instanceRepo.findOne({
        where: { id: notification.instanceId },
      });

      await this.jpushService.push({
        userId: notification.receiverId,
        title: notification.title,
        content: notification.content,
        extra: {
          type: notification.type,
          instanceId: notification.instanceId,
          notificationId: notification.id,
          title: instance?.title || '',
        },
      });

      await this.updatePushStatus(notification.id, 1);
      this.logger.debug(`极光推送成功: ${notification.receiverId}`);
    } catch (error) {
      this.logger.error(`极光推送失败: ${error.message}`);
      await this.updatePushStatus(notification.id, 2);
      throw error;
    }
  }

  private async updatePushStatus(id: string, status: number): Promise<void> {
    await this.notificationRepo.update(
      { id },
      {
        pushStatus: status,
        pushTime: status === 1 ? getTimeInt() : undefined,
      },
    );
  }

  async markAsRead(id: string, userId: string): Promise<void> {
    const notification = await this.notificationRepo.findOneBy({ id });
    if (!notification) throw new Error('通知不存在');
    if (notification.receiverId !== userId) {
      throw new Error('无权操作');
    }

    notification.isRead = 'Y';
    notification.readTime = getTimeInt();
    await this.notificationRepo.save(notification);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepo
      .createQueryBuilder()
      .update(AuditNotification)
      .set({ isRead: 'Y', readTime: getTimeInt() })
      .where('receiver_id = :userId AND is_read = :isRead', {
        userId,
        isRead: 'N',
      })
      .execute();
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepo.count({
      where: { receiverId: userId, isRead: 'N' },
    });
  }

  async getNotifications(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<{ list: AuditNotification[]; total: number; page: number; pageSize: number }> {
    const [list, total] = await this.notificationRepo.findAndCount({
      where: { receiverId: userId },
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return { list, total, page, pageSize };
  }
}