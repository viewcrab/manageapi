import { Module } from '@nestjs/common';
import { ArchitectureService } from './architecture.service';
import { ArchitectureController } from './architecture.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Architecture } from './entities/architecture.entity';
import { ArchitectureUser } from './entities/architecture-user.entity';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Architecture, ArchitectureUser]),
    UserModule,
  ],
  controllers: [ArchitectureController],
  providers: [ArchitectureService],
})
export class ArchitectureModule {}
