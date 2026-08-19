// modules/quickCode/quickCode.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
import { QuickCodeService } from './quickCode.service';
import { QuickCodeController } from './quickCode.controller';
import { QuickCodeCacheService } from './quickCode.cache.service';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [TypeOrmModule.forFeature([QuickCodeGroup, QuickCode]), RedisModule],
  controllers: [QuickCodeController],
  providers: [QuickCodeService, QuickCodeCacheService],
  exports: [QuickCodeService, QuickCodeCacheService],
})
export class QuickCodeModule {}