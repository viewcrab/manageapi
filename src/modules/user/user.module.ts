// src/modules/user/user.module.ts
import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { QrLoginService } from './qr-login.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '@app/common/guards/jwt.strategy';
import { AuthModule } from '../auth/auth.module';
import { WebSocketModule } from '../websocket/websocket.module';
import { RedisModule } from '../redis/redis.module'; // ✅ 新增
import { ScheduleModule } from '@nestjs/schedule';
import { UserRepository } from './user.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
    AuthModule,
    WebSocketModule,
    RedisModule, // ✅ 注入 RedisModule
    ScheduleModule.forRoot(),
  ],
  controllers: [UserController],
  providers: [
    UserService,
    UserRepository,
    JwtService,
    JwtStrategy,
    QrLoginService,
  ],
  exports: [UserService, UserRepository],
})
export class UserModule {}
