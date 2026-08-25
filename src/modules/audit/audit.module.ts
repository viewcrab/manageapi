// src/modules/audit/audit.module.ts
import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditController } from './audit.controller';
import { NotificationController } from './notification.controller';
import { AuditService } from './audit.service';
import { AuditRepository } from './audit.repository';
import { AuditFlow } from './entities/audit-flow.entity';
import { AuditNodeTemplate } from './entities/audit-node-template.entity';
import { AuditInstance } from './entities/audit-instance.entity';
import { AuditNodeInstance } from './entities/audit-node-instance.entity';
import { AuditNodeApprover } from './entities/audit-node-approver.entity';
import { AuditWithdrawHistory } from './entities/audit-withdraw-history.entity';
import { AuditNotification } from './entities/audit-notification.entity';
import { NotificationService } from './services/notification.service';
import { NotificationRepository } from './services/notification.repository';
import { JPushService } from './services/jpush.service';
import { WebSocketModule } from '../websocket/websocket.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuditFlow,
      AuditNodeTemplate,
      AuditInstance,
      AuditNodeInstance,
      AuditNodeApprover,
      AuditWithdrawHistory,
      AuditNotification,
    ]),
    WebSocketModule,
    RedisModule,
  ],
  controllers: [AuditController, NotificationController],
  providers: [
    AuditService,
    AuditRepository,
    NotificationService,
    NotificationRepository,
    JPushService,
  ],
  exports: [AuditService],
})
export class AuditModule implements OnModuleInit {
  constructor(private readonly auditService: AuditService) {}

  async onModuleInit() {
    await this.auditService.ensureAuditTables();
  }
}
