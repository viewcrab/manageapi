import { Module } from '@nestjs/common';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@app/entities/user.entity';
import { RoleResource } from '@app/modules/auth/entities/role-resource.entity';
import { Role } from '@app/modules/auth/entities/role.entity';
import { UserRole } from '@app/modules/auth/entities/user-role.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { PermissionCacheService } from './permission-cache.service';
import { WebSocketModule } from '../websocket/websocket.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RoleResource, Role, UserRole, Resource]),
    WebSocketModule,
    RedisModule,
  ],
  controllers: [RoleController],
  providers: [
    RoleService,
    PermissionCacheService,
  ],
  exports: [PermissionCacheService],
})
export class AuthModule {}