import { Module } from '@nestjs/common';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Billing } from './billing.entity';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';
import { BillingRepository } from './billing.repository';
@Module({
  imports: [TypeOrmModule.forFeature([Billing]), QuickCodeModule],
  controllers: [BillingController],
  providers: [BillingService, BillingRepository],
})
export class BillingModule {}
