// src/modules/audit/services/notification.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { AuditNotification } from '../entities/audit-notification.entity';
import { AuditInstance } from '../entities/audit-instance.entity';
import { getTimeInt } from '@app/utils';

/**
 * 通知仓储层：封装 AuditNotification / AuditInstance 的数据访问。
 * NotificationService 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(AuditNotification)
    private readonly notificationRepo: Repository<AuditNotification>,
    @InjectRepository(AuditInstance)
    private readonly instanceRepo: Repository<AuditInstance>,
  ) {}

  createNotification(
    partial: DeepPartial<AuditNotification>,
  ): AuditNotification {
    return this.notificationRepo.create(partial);
  }

  saveNotification(
    notification: AuditNotification,
  ): Promise<AuditNotification> {
    return this.notificationRepo.save(notification);
  }

  findNotificationById(id: string): Promise<AuditNotification | null> {
    return this.notificationRepo.findOneBy({ id });
  }

  /** 更新推送状态（可选写 pushTime） */
  updatePushStatus(id: string, status: number): Promise<void> {
    return this.notificationRepo
      .update(
        { id },
        {
          pushStatus: status,
          pushTime: status === 1 ? getTimeInt() : undefined,
        },
      )
      .then(() => undefined);
  }

  /** 批量已读（update 语句，不加更新时间） */
  markAllAsRead(userId: string): Promise<void> {
    return this.notificationRepo
      .createQueryBuilder()
      .update(AuditNotification)
      .set({ isRead: 'Y', readTime: getTimeInt() })
      .where('receiver_id = :userId AND is_read = :isRead', {
        userId,
        isRead: 'N',
      })
      .execute()
      .then(() => undefined);
  }

  countUnread(userId: string): Promise<number> {
    return this.notificationRepo.count({
      where: { receiverId: userId, isRead: 'N' },
    });
  }

  findNotificationsByUser(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<[AuditNotification[], number]> {
    return this.notificationRepo.findAndCount({
      where: { receiverId: userId },
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  findInstanceById(id: string): Promise<AuditInstance | null> {
    return this.instanceRepo.findOne({ where: { id } });
  }
}
