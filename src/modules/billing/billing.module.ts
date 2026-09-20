import { Module, OnModuleInit } from '@nestjs/common';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { BillingAiController } from './billing-ai.controller';
import { BillingAiService } from './billing-ai.service';
import { BillingCategoryController } from './billing-category.controller';
import { BillingCategoryAdminController } from './billing-category.admin.controller';
import { BillingCategoryService } from './billing-category.service';
import { BillingCategoryRepository } from './billing-category.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Billing } from './billing.entity';
import { BillingCategory } from './entities/billing-category.entity';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';
import { FamilyModule } from '@app/modules/family/family.module';
import { TencentModule } from '@app/modules/tencent/tencent.module';
import { BillingRepository } from './billing.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([Billing, BillingCategory]),
    QuickCodeModule,
    // 家庭账本口径：BillingService 借 FamilyService 做成员校验 + userIds 解析
    // （FamilyModule 不依赖 BillingModule，无循环）
    FamilyModule,
    // 拍照识别 / 语音记账：腾讯云 OCR、ASR 的封装（密钥在那边读 .env）
    TencentModule,
  ],
  controllers: [
    BillingController,
    BillingAiController,
    BillingCategoryController,
    BillingCategoryAdminController,
  ],
  providers: [
    BillingService,
    BillingAiService,
    BillingRepository,
    BillingCategoryService,
    BillingCategoryRepository,
  ],
})
export class BillingModule implements OnModuleInit {
  constructor(private readonly billingRepository: BillingRepository) {}

  async onModuleInit() {
    await this.billingRepository.ensureTables();
  }
}
