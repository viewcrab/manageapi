import { Module } from '@nestjs/common';
import { APP_GUARD, DiscoveryModule } from '@nestjs/core';
import { RoleService } from './role.service';
import { RoleRepository } from './role.repository';
import { RoleController } from './role.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '@app/common/guards/jwt-auth.guard';
import { PermissionGuard } from '@app/common/guards/permission.guard';
import { User } from '@app/entities/user.entity';
import { RoleResource } from '@app/modules/auth/entities/role-resource.entity';
import { Role } from '@app/modules/auth/entities/role.entity';
import { UserRole } from '@app/modules/auth/entities/user-role.entity';
import { RoleApiPermission } from './entities/role-api-permission.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { PermissionCacheService } from './permission-cache.service';
import { PermissionCacheRepository } from './permission-cache.repository';
import { PermissionSyncService } from './permission-sync.service';
import { PermissionSyncRepository } from './permission-sync.repository';
import { ApiPermissionService } from './api-permission.service';
import { ApiPermissionRepository } from './api-permission.repository';
import { ApiPermissionController } from './api-permission.controller';
import { WebSocketModule } from '../websocket/websocket.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      RoleResource,
      Role,
      UserRole,
      Resource,
      RoleApiPermission,
    ]),
    // 提供 DiscoveryService，供 PermissionSyncService 扫描 @RequirePermission 元数据
    DiscoveryModule,
    WebSocketModule,
    RedisModule,
  ],
  controllers: [RoleController, ApiPermissionController],
  providers: [
    RoleService,
    RoleRepository,
    PermissionCacheService,
    PermissionCacheRepository,
    // 启动时自动扫描 @RequirePermission 并补齐 ELEMENT 权限资源（缺什么补什么）
    PermissionSyncService,
    PermissionSyncRepository,
    // 独立「接口权限」体系（角色 ↔ 接口权限码，非菜单授权）
    ApiPermissionService,
    ApiPermissionRepository,
    // 全局守卫：先认证（JwtAuthGuard，支持 @Public），后校验接口权限码（PermissionGuard）
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
  exports: [PermissionCacheService],
})
export class AuthModule {}
