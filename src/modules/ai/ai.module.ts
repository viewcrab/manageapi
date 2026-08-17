import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@app/entities/user.entity';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiRateLimitGuard } from '@app/common/guards/ai-rate-limit.guard';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [AiController],
  providers: [AiService, AiRateLimitGuard],
})
export class AiModule {}
