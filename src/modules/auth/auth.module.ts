import { Module } from '@nestjs/common';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from '../user/user.service';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from '../user/jwt.strategy';
import { RoleResource } from '@app/modules/auth/entities/role-resource.entity';
import { Role } from '@app/modules/auth/entities/role.entity';
import { UserRole } from '@app/modules/auth/entities/user-role.entity';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { PermissionCacheService } from './permission-cache.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([User, RoleResource, Role, UserRole, Resource]),
  ],
  controllers: [RoleController],
  providers: [
    RoleService,
    UserService,
    JwtService,
    JwtStrategy,
    PermissionCacheService,
  ],
  exports: [PermissionCacheService],
})
export class AuthModule {}
