import { Module } from '@nestjs/common';
import { AppController } from './controller/app.controller';
import { AppService } from './service/app.service';
import { AboutController } from './controller/about.controller';
import { AboutService } from './service/about.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from '@modules/user/user.module';
import { CategoryModule } from '@modules/category/category.module';
import { QuickCodeModule } from '@modules/quickCode/quickCode.module';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '@app/common/guards/jwt.strategy';
import { FamilyModule } from '@modules/family/family.module';
import { BillingModule } from '@modules/billing/billing.module';
import { ResourceModule } from '@modules/resource/resource.module';
import { AuthModule } from '@modules/auth/auth.module';
import { QuestionModule } from '@modules/question/question.module';
import { WebSocketModule } from '@modules/websocket/websocket.module';
import { ScheduleModule } from '@nestjs/schedule';
import { FileModule } from './modules/file/file.module';
import { AppMgmtModule } from './modules/app/app.module';
import { AiModule } from './modules/ai/ai.module';
import { CacheModule } from '@nestjs/cache-manager';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }), // 全局可用
    CacheModule.register({
      isGlobal: true,
      max: 100, // 最多缓存100条
      ttl: 3600 * 1000, // 默认缓存1小时（毫秒）
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          type: 'mysql',
          host: config.get('DB_HOST', 'localhost'),
          port: config.get('DB_PORT', 3306),
          username: config.get('DB_USERNAME'),
          password: config.get('DB_PASSWORD'),
          database: config.get('DB_DATABASE'),
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: false, // 90 张表已存在且结构稳定，关闭自动建表避免 InnoDB 行大小超限 ER_TOO_BIG_ROWSIZE
          logging: process.env.NODE_ENV === 'development',
        };
      },
    }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          secret: config.get<string>('JWT_SECRET'),
          signOptions: { expiresIn: config.get('JWT_EXPIRES_IN', '3600s') },
        };
      },
    }),
    WebSocketModule,
    UserModule,
    CategoryModule,
    QuickCodeModule,
    FamilyModule,
    BillingModule,
    ResourceModule,
    AuthModule,
    QuestionModule,
    ScheduleModule.forRoot(),
    FileModule,
    AppMgmtModule,
    AiModule,
  ],
  controllers: [AppController, AboutController],
  providers: [AppService, AboutService, JwtStrategy],
})
export class AppModule {}
