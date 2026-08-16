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
@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
    AuthModule,
    WebSocketModule,
  ],
  controllers: [UserController],
  providers: [UserService, JwtService, JwtStrategy, QrLoginService],
})
export class UserModule {}
