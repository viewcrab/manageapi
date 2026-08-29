import { Module, OnModuleInit } from '@nestjs/common';
import { ArchitectureService } from './architecture.service';
import { ArchitectureRepository } from './architecture.repository';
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
  providers: [ArchitectureService, ArchitectureRepository],
  exports: [ArchitectureService, ArchitectureRepository],
})
export class ArchitectureModule implements OnModuleInit {
  constructor(private readonly architectureService: ArchitectureService) {}

  async onModuleInit() {
    // 幂等建表/改列：确保 owner_id 可空（负责人可选，创建时不再默认设负责人）
    await this.architectureService.ensureArchitectureTables();
  }
}
