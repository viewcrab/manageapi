import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './filter/http.exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WrapResponseInterceptor } from './filter/wrapResponseInterceptor';
// import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
   app.enableCors({
    origin: (origin, callback) => {
      // 允许所有来源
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
    .addBearerAuth() // 如果需要 JWT 认证
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  // app.useGlobalPipes(
  //   new ValidationPipe({
  //     whitelist: true, // 自动过滤掉 DTO 中未定义的字段
  //     forbidNonWhitelisted: true, // 如果有未定义字段，直接报错
  //     transform: true, // 自动将 payload 转为 DTO 类实例
  //     disableErrorMessages: false, // 开发时建议保留错误信息
  //   }),
  // );
  await app.listen(process.env.PORT ?? 3000);
}

// 处理Promise
bootstrap().catch((error) => {
  console.error('启动应用失败:', error);
  process.exit(1);
});
