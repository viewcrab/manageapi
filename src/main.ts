// main.ts
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './filter/http.exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WrapResponseInterceptor } from './filter/wrapResponseInterceptor';
import { join } from 'path';
import { getLogLevels, isProduction } from './utils/logger';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  // ✅ 使用统一的日志配置
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(),
    abortOnError: !isProduction(),
  });

  // ✅ 直接创建 Logger 实例，而不是从容器获取
  const logger = new Logger('Bootstrap');

  // 静态文件服务
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/static/',
  });

  // CORS 配置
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
      'App-Version'
    ],
    exposedHeaders: ['Authorization'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
    maxAge: 86400,
  });

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new WrapResponseInterceptor());

  const config = new DocumentBuilder()
    .setTitle('我的 API')
    .setDescription('API 接口文档')
    .setVersion('1.0')
    .addTag('用户')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  // ✅ 使用统一 Logger 记录启动信息
  logger.log(`🚀 应用已启动: http://localhost:${port}`);
  logger.log(`📚 API 文档: http://localhost:${port}/api-docs`);
  logger.log(`🌍 环境: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`📝 日志级别: ${process.env.LOG_LEVEL || 'default'}`);
}

bootstrap().catch((error) => {
  // ✅ 使用统一的错误日志
  const logger = new Logger('Bootstrap');
  logger.error('启动应用失败:', error.stack);
  process.exit(1);
});