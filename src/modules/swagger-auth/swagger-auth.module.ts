// src/modules/swagger-auth/swagger-auth.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { User } from '@app/entities/user.entity';
import { SwaggerAuthController } from './swagger-auth.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
  ],
  controllers: [SwaggerAuthController],
})
export class SwaggerAuthModule {}
