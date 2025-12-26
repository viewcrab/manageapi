import { Module } from '@nestjs/common';
import { AppController } from '../controller/app.controller';
import { AppService } from '../service/app.service';
import { AboutController } from '../controller/about.controller';
import { AboutService } from '../service/about.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from './user/user.module';
import { User } from '../entities/user.entity';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }), // 全局可用
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('DB_HOST', 'localhost'),
        port: config.get('DB_PORT', 3306),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_DATABASE'),
        entities: [__dirname + 'src/**/*.entity{.ts,.js}', User],
        synchronize: process.env.NODE_ENV !== 'production', // 仅开发环境自动建表
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    UserModule,
  ],
  controllers: [AppController, AboutController],
  providers: [AppService, AboutService],
})
export class AppModule {}
