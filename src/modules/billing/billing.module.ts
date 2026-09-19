import { Module, OnModuleInit } from '@nestjs/common';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { BillingCategoryController } from './billing-category.controller';
import { BillingCategoryAdminController } from './billing-category.admin.controller';
import { BillingCategoryService } from './billing-category.service';
import { BillingCategoryRepository } from './billing-category.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Billing } from './billing.entity';
import { BillingCategory } from './entities/billing-category.entity';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';
import { BillingRepository } from './billing.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([Billing, BillingCategory]),
    QuickCodeModule,
  ],
  controllers: [
    BillingController,
    BillingCategoryController,
    BillingCategoryAdminController,
  ],
  providers: [
    BillingService,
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
