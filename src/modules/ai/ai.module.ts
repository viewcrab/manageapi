import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { Billing } from '@app/modules/billing/billing.entity';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';
import { BillingStatsTool } from './tools/billing-stats.tool';

@Module({
  imports: [TypeOrmModule.forFeature([Billing]), QuickCodeModule],
  controllers: [AiController],
  providers: [
    AiService,
    // 所有 AiTool 实现都必须注册在这里，以便 AiService 构造函数注入。
    BillingStatsTool,
  ],
})
export class AiModule {}
