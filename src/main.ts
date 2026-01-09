import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './filter/http.exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { WrapResponseInterceptor } from './filter/WrapResponseInterceptor';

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
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
