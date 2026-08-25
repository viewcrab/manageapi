// main.ts
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { join } from 'path';
import { getLogLevels, isProduction } from './utils/logger';
import { Logger, ValidationPipe } from '@nestjs/common';
import { createSwaggerAuthMiddleware } from './common/middleware/swagger-auth.middleware';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(),
    abortOnError: !isProduction(),
  });

  const logger = new Logger('Bootstrap');

  // ✅ 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 自动过滤 DTO 中未定义的字段
      forbidNonWhitelisted: true, // 如果有未定义字段，直接报错
      transform: true, // 自动将 payload 转为 DTO 类实例
      transformOptions: {
        enableImplicitConversion: true, // 启用隐式类型转换
      },
      // 开发环境显示详细错误信息，生产环境简化
      disableErrorMessages: !isProduction() ? false : true,
    }),
  );

  // 静态文件服务
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/static/',
  });

  app.enableCors({
    origin: (origin, callback) => {
      callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'x-access-token',
      'X-CSRF-Token',
      'Platform',
      'App-Version',
    ],
    exposedHeaders: ['Authorization'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
    maxAge: 86400,
  });

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  const config = new DocumentBuilder()
    .setTitle('我的 API')
    .setDescription('API 接口文档')
    .setVersion('1.0')
    .addTag('用户')
    .addBearerAuth()
    .build();

  // ✅ Swagger 文档鉴权：需携带有效的访问令牌（Header x-access-token / Bearer / ?token= / Cookie）才能查看
  // 注意：Express 5 挂载路径为前缀匹配，`/api-docs` 不会命中 `/api-docs-json`，需显式列出
  app.use(
    ['/api-docs', '/api-docs-json', '/api-docs-yaml'],
    createSwaggerAuthMiddleware(),
  );

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`🚀 应用已启动: http://localhost:${port}`);
  logger.log(`📚 API 文档: http://localhost:${port}/api-docs`);
  logger.log(`🌍 环境: ${process.env.NODE_ENV || 'development'}`);
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error('启动应用失败:', error.stack);
  process.exit(1);
});
