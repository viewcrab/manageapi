import { Module, MiddlewareConsumer } from '@nestjs/common';
import { AppController } from './controller/app.controller';
import { AppService } from './service/app.service';
import { AboutController } from './controller/about.controller';
import { AboutService } from './service/about.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from '@modules/user/user.module';
import { SwaggerAuthModule } from '@modules/swagger-auth/swagger-auth.module';
import { CategoryModule } from '@modules/category/category.module';
import { QuickCodeModule } from '@modules/quickCode/quickCode.module';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '@app/common/guards/jwt.strategy';
import { FamilyModule } from '@modules/family/family.module';
import { BillingModule } from '@modules/billing/billing.module';
import { ResourceModule } from '@modules/resource/resource.module';
import { AuthModule } from '@modules/auth/auth.module';
import { WebSocketModule } from '@modules/websocket/websocket.module';
import { ScheduleModule } from '@nestjs/schedule';
import { FileModule } from './modules/file/file.module';
import { AppMgmtModule } from './modules/app/app.module';
import { AiModule } from '@modules/ai/ai.module';
import { RedisModule } from '@modules/redis/redis.module';
import { ArchitectureModule } from '@modules/architecture/architecture.module';
import { AuditModule } from '@modules/audit/audit.module';
import { BlogModule } from '@modules/blog/blog.module';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { MetricsModule } from '@app/common/metrics/metrics.module';

// 注意：移除 CacheModule 的导入

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => {
        // ✅ 启动时校验关键配置
        if (!config.JWT_SECRET) {
          throw new Error('JWT_SECRET is required in environment variables');
        }
        return config;
      },
    }),
    // 移除 CacheModule.register(...)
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
          synchronize: false,
          logging: process.env.NODE_ENV === 'development',
        };
      },
    }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET is not configured');
        }
        return {
          secret,
          signOptions: {
            expiresIn: config.get('JWT_EXPIRES_IN', '3600s'),
            issuer: config.get('JWT_ISSUER', 'my-app'),
          },
        };
      },
    }),
    RedisModule, // 添加 Redis 模块
    WebSocketModule,
    UserModule,
    SwaggerAuthModule,
    CategoryModule,
    QuickCodeModule,
    FamilyModule,
    BillingModule,
    ResourceModule,
    AuthModule,
    ScheduleModule.forRoot(),
    FileModule,
    AppMgmtModule,
    AiModule,
    ArchitectureModule,
    AuditModule,
    BlogModule,
    MetricsModule,
  ],
  controllers: [AppController, AboutController],
  providers: [AppService, AboutService, JwtStrategy],
})
export class AppModule {
  /** 全局请求日志中间件：注入 requestId + 记录请求耗时 */
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
