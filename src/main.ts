import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './filter/http.exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WrapResponseInterceptor } from './filter/wrapResponseInterceptor';
// import { ValidationPipe } from '@nestjs/common';

const allowedOrigins = [
  'https://example.com',
  'https://admin.yoursite.com',
  'http://localhost:3000', // 开发环境
  'http://localhost:5173',
];

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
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

  app.enableCors({
    origin: (origin, callback: (val: any, is?: boolean) => void) => {
      // 允许无 origin 的请求（如移动 App、curl、Postman）
      if (!origin) {
        return callback(null, true);
      }

      // 检查 origin 是否在白名单中
      if (allowedOrigins.includes(origin)) {
        callback(null, true); // 允许
      } else {
        callback(new Error('Not allowed by CORS')); // 拒绝
      }
    },
    credentials: true, // 如果需要携带 cookie
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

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
bootstrap();
