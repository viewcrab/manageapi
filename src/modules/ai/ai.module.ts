import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { Billing } from '@app/modules/billing/billing.entity';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';

@Module({
  imports: [TypeOrmModule.forFeature([Billing]), QuickCodeModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
