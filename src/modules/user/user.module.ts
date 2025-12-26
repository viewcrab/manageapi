import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { JwtModule } from '@nestjs/jwt';
@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET, // ⚠️ 生产环境用 .env
      signOptions: { expiresIn: '1d' }, // Token 有效期
    }),
  ],
  controllers: [UserController],
  providers: [UserService, JwtService],
})
export class UserModule {}
