import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@app/entities/user.entity';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiRepository } from './ai.repository';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [AiController],
  providers: [AiService, AiRepository],
})
export class AiModule {}
