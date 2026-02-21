import { Module } from '@nestjs/common';
import { QuickCodeService } from './quickCode.service';
import { QuickCodeController } from './quickCode.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
@Module({
  imports: [TypeOrmModule.forFeature([QuickCodeGroup, QuickCode])],
  controllers: [QuickCodeController],
  providers: [QuickCodeService],
  exports: [QuickCodeService],
})
export class QuickCodeModule {}
