import { Module } from '@nestjs/common';
import { ResourceService } from './resource.service';
import { ResourceController } from './resource.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resource } from '@app/modules/resource/entities/resource.entity';
import { JwtModule } from '@nestjs/jwt';
@Module({
  imports: [
    TypeOrmModule.forFeature([Resource]),
    JwtModule.register({
      secret: process.env.JWT_SECRET, // ⚠️ 生产环境用 .env
      signOptions: { expiresIn: '1d' }, // Token 有效期
    }),
  ],
  controllers: [ResourceController],
  providers: [ResourceService],
})
export class ResourceModule {}
