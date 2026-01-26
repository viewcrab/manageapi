import { Module } from '@nestjs/common';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from '../user/user.service';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from '../user/jwt.strategy';
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [RoleController],
  providers: [RoleService, UserService, JwtService, JwtStrategy],
})
export class AuthModule {}
