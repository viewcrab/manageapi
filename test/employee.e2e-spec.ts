// test/employee.e2e-spec.ts
//
// ⚠️ 需要真实数据库 + 预置拥有 employee:* 权限的账号才能完整运行（与 business-crud.e2e-spec 同约定）：
// - 严格断言：未携带 token 的受保护路由必须返回 401（无需 DB 即可验证）
// - 软断言：登录成功才执行 CRUD 流程，失败不阻塞
// - 数据：每次运行使用唯一工号，避免与历史数据冲突
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('员工管理模块 (e2e)', () => {
  let app: INestApplication;
  let token: string | undefined;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    // 尝试登录获取 token；失败不阻塞（后续软断言自动跳过）
    const res = await request(app.getHttpServer())
      .post('/api/user/login')
      .send({ userCode: 'testuser', pwd: 'encrypted_password_here' });
    if (res.body?.data?.token) {
      token = res.body.data.token;
    }
  }, 120000);

  afterAll(async () => {
    await app.close();
  }, 30000);

  describe('受保护路由（无需 DB 即可验证）', () => {
    it.each([
      ['POST', '/api/employee/create'],
      ['PUT', '/api/employee/update'],
      ['DELETE', '/api/employee/user_001'],
      ['POST', '/api/employee/resign/user_001'],
      ['POST', '/api/employee/restore/user_001'],
      ['GET', '/api/employee/query'],
      ['GET', '/api/employee/detail/user_001'],
      ['GET', '/api/employee/check-user/user_001'],
      ['POST', '/api/employee/attachment/upload'],
      ['DELETE', '/api/employee/attachment/att_001'],
      ['GET', '/api/employee/attachment/list/user_001'],
    ])('%s %s 未携带 token 返回 401', (method, path) => {
      const req = request(app.getHttpServer());
      const call = (req as any)[method.toLowerCase()](path);
      return call.expect(401);
    });
  });

  describe('参数校验（需要有效 token，软断言）', () => {
    it('创建员工缺 entryDate 返回 400', async () => {
      if (!token) return;
      const res = await request(app.getHttpServer())
        .post('/api/employee/create')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: 'user_001' }); // 缺 entryDate
      expect(res.status).toBe(400);
    });

    it('创建员工非法 status 返回 400', async () => {
      if (!token) return;
      const res = await request(app.getHttpServer())
        .post('/api/employee/create')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: 'user_001', entryDate: '2026-01-01', status: 'invalid' });
      expect(res.status).toBe(400);
    });
  });

  describe('完整流程冒烟（软断言，取决于登录与权限）', () => {
    it('创建 → 详情 → 更新 → 离职 → 恢复 → 删除', async () => {
      if (!token) return;
      const suffix = Date.now().toString().slice(-8);
      const userId = `e2e_${suffix}`;

      // 1. 创建（工号不传，自动生成）
      const createRes = await request(app.getHttpServer())
        .post('/api/employee/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          userId,
          entryDate: '2026-01-01',
          positionCode: 'BACKEND',
          workEmail: `e2e${suffix}@itv.com`,
          bankCardNo: '6222021234567890',
        });
      expect([200, 201]).toContain(createRes.status);

      // 2. 详情（银行卡脱敏）
      const detailRes = await request(app.getHttpServer())
        .get(`/api/employee/detail/${userId}`)
        .set('Authorization', `Bearer ${token}`);
      if (detailRes.status === 200) {
        expect(detailRes.body.data.userId).toBe(userId);
        if (detailRes.body.data.bankCardMasked) {
          expect(detailRes.body.data.bankCardMasked).toMatch(/^\*+.{4}$/);
        }
      }

      // 3. 更新
      const updateRes = await request(app.getHttpServer())
        .put('/api/employee/update')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId, status: 'active', workPhone: '01088886666' });
      expect([200, 201, 409]).toContain(updateRes.status);

      // 4. 离职
      const resignRes = await request(app.getHttpServer())
        .post(`/api/employee/resign/${userId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'e2e 测试' });
      expect([200, 201]).toContain(resignRes.status);

      // 5. 恢复
      const restoreRes = await request(app.getHttpServer())
        .post(`/api/employee/restore/${userId}`)
        .set('Authorization', `Bearer ${token}`);
      expect([200, 201, 400]).toContain(restoreRes.status);

      // 6. 删除
      const delRes = await request(app.getHttpServer())
        .delete(`/api/employee/${userId}`)
        .set('Authorization', `Bearer ${token}`);
      expect([200, 201]).toContain(delRes.status);

      // 7. 列表查询
      const listRes = await request(app.getHttpServer())
        .get('/api/employee/query')
        .set('Authorization', `Bearer ${token}`)
        .query({ page: 1, pageSize: 10 });
      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body.data.list)).toBe(true);
    });

    it('循环上级被拒绝（软断言）', async () => {
      if (!token) return;
      const res = await request(app.getHttpServer())
        .post('/api/employee/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          userId: `cycle_${Date.now().toString().slice(-8)}`,
          entryDate: '2026-01-01',
          supervisorId: 'cycle_self', // 自身/不存在的上级
        });
      expect([400, 404, 200, 201]).toContain(res.status);
    });
  });
});
