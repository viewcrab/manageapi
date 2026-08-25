import { Module } from '@nestjs/common';
import { ResourceService } from './resource.service';
import { ResourceRepository } from './resource.repository';
import { ResourceController } from './resource.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { JwtModule } from '@nestjs/jwt';
import { ResourceModule as ResourceModuleEntity } from './entities/resource-module.entity';
import { ResourceModuleService } from './resource-module.service';
import { ResourceModuleRepository } from './resource-module.repository';
import { ResourceModuleController } from './resource-module.controller';
@Module({
  imports: [
    TypeOrmModule.forFeature([Resource, ResourceModuleEntity]),
    JwtModule.register({
      secret: process.env.JWT_SECRET, // ⚠️ 生产环境用 .env
      signOptions: { expiresIn: '1d' }, // Token 有效期
    }),
  ],
  controllers: [ResourceController, ResourceModuleController],
  providers: [
    ResourceService,
    ResourceRepository,
    ResourceModuleService,
    ResourceModuleRepository,
  ],
})
export class ResourceModule {}
