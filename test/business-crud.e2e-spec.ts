// test/business-crud.e2e-spec.ts
//
// ⚠️ 需要真实数据库 + 预置测试账号才能完整运行（与 auth.e2e-spec 同约定）：
// - 软断言：登录成功才记录 token，登录失败不阻塞后续 401 断言
// - 严格断言：未携带 token 的受保护路由必须返回 401（无需 DB 即可验证）
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('业务模块 CRUD (e2e)', () => {
  let app: INestApplication;
  let token: string | undefined;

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

    // 尝试登录以获取 token；失败不阻塞（后续受保护路由断言不依赖 token）
    const res = await request(app.getHttpServer())
      .post('/api/user/login')
      .send({ userCode: 'testuser', pwd: 'encrypted_password_here' });
    if (res.body?.data?.token) {
      token = res.body.data.token;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('受保护路由（无需 DB 即可验证）', () => {
    it.each([
      '/api/user/query',
      '/api/family/query',
      '/api/blog/article/recommend',
      '/api/billings/summary/platform',
    ])('GET %s 未携带 token 返回 401', (path) =>
      request(app.getHttpServer()).get(path).expect(401),
    );

    // 「记一笔」的识别接口是按次计费的，必须先过登录态：
    // 401 在 guard 阶段就返回，走不到 multer / aiapi，所以不带文件也能断言
    it.each(['/api/billings/ai/parse-image', '/api/billings/ai/parse-voice'])(
      'POST %s 未携带 token 返回 401',
      (path) => request(app.getHttpServer()).post(path).expect(401),
    );
  });

  describe('CRUD 冒烟（需要 token 与真实数据）', () => {
    it('博客专题创建（软断言，取决于登录是否成功）', async () => {
      if (!token) return;
      const res = await request(app.getHttpServer())
        .post('/api/blog/topic/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: `e2e-topic-${Date.now()}`,
          slug: `e2e-${Date.now()}`,
        });
      expect([200, 201]).toContain(res.status);
    });
  });
});
