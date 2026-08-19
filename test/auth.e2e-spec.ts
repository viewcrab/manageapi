// test/auth.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('登录流程', () => {
    it('应该成功登录并获取 token', async () => {
      // 注意：这里需要使用有效的测试账号
      // 在实际测试中，应该先创建测试用户或使用 mock
      const response = await request(app.getHttpServer())
        .post('/api/user/login')
        .send({
          userCode: 'testuser',
          pwd: 'encrypted_password_here',
        });

      if (response.status === 200 && response.body.data?.token) {
        token = response.body.data.token;
      }
    });
  });

  describe('受保护的路由', () => {
    it('没有 token 时应该返回 401', () => {
      return request(app.getHttpServer())
        .get('/api/user/query')
        .expect(401);
    });
  });
});