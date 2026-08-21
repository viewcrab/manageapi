// test/audit.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Audit Module (e2e)', () => {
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

    // 获取测试token
    // 实际测试中需要先登录获取token
  });

  afterAll(async () => {
    await app.close();
  });

  describe('流程模板管理', () => {
    it('应该创建流程模板', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/audit/flow/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: '测试流程',
          description: 'E2E测试流程',
        });

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.name).toBe('测试流程');
    });

    it('应该获取流程模板列表', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/audit/flow/list')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('节点模板管理', () => {
    let flowId: string;

    beforeAll(async () => {
      // 创建测试流程
      const response = await request(app.getHttpServer())
        .post('/api/audit/flow/create')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: '节点测试流程' });
      flowId = response.body.data.id;
    });

    it('应该创建审核节点', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/audit/node/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flowId,
          nodeName: '部门经理审核',
          nodeOrder: 1,
          nodeType: 'APPROVE',
          strategy: 'ANY',
          approverCount: 2,
        });

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.nodeName).toBe('部门经理审核');
    });

    it('应该获取节点的审核人列表', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/audit/node/list/${flowId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('审核实例管理', () => {
    let flowId: string;
    let nodeId: string;

    beforeAll(async () => {
      // 创建测试流程和节点
      const flowRes = await request(app.getHttpServer())
        .post('/api/audit/flow/create')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: '审核测试流程' });
      flowId = flowRes.body.data.id;

      const nodeRes = await request(app.getHttpServer())
        .post('/api/audit/node/create')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flowId,
          nodeName: '测试审核节点',
          nodeOrder: 1,
          nodeType: 'APPROVE',
          strategy: 'ANY',
          approverCount: 1,
        });
      nodeId = nodeRes.body.data.id;
    });

    it('应该保存草稿', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/audit/instance/draft')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flowId,
          title: '草稿测试',
          content: '草稿内容',
          nodeApprovers: [
            {
              nodeTemplateId: nodeId,
              userIds: ['user_002'],
            },
          ],
        });

      expect(response.status).toBe(201);
      expect(response.body.data.status).toBe(0); // DRAFT
    });

    it('提交草稿时不能选择自己', async () => {
      const draftRes = await request(app.getHttpServer())
        .post('/api/audit/instance/draft')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flowId,
          title: '测试提交',
          nodeApprovers: [
            {
              nodeTemplateId: nodeId,
              userIds: ['user_001'], // 假设user_001是发起人
            },
          ],
        });

      const instanceId = draftRes.body.data.id;

      const response = await request(app.getHttpServer())
        .post('/api/audit/instance/submit')
        .set('Authorization', `Bearer ${token}`)
        .send({
          instanceId,
          nodeApprovers: [
            {
              nodeTemplateId: nodeId,
              userIds: ['user_001'],
            },
          ],
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('不能选择自己');
    });

    it('应该完整走通审核流程', async () => {
      // 1. 创建草稿
      const draftRes = await request(app.getHttpServer())
        .post('/api/audit/instance/draft')
        .set('Authorization', `Bearer ${token}`)
        .send({
          flowId,
          title: '完整流程测试',
          content: '测试内容',
          nodeApprovers: [
            {
              nodeTemplateId: nodeId,
              userIds: ['user_002'],
            },
          ],
        });

      const instanceId = draftRes.body.data.id;

      // 2. 提交草稿
      const submitRes = await request(app.getHttpServer())
        .post('/api/audit/instance/submit')
        .set('Authorization', `Bearer ${token}`)
        .send({
          instanceId,
          nodeApprovers: [
            {
              nodeTemplateId: nodeId,
              userIds: ['user_002'],
            },
          ],
        });

      expect(submitRes.status).toBe(201);
      expect(submitRes.body.data.status).toBe(1); // PENDING

      // 3. 审核通过（用user_002）
      const auditRes = await request(app.getHttpServer())
        .post('/api/audit/instance/audit')
        .set('Authorization', `Bearer ${token}`)
        .send({
          instanceId,
          status: 1,
          comment: '测试通过',
        });

      expect(auditRes.status).toBe(201);

      // 4. 查看详情
      const detailRes = await request(app.getHttpServer())
        .get(`/api/audit/instance/detail/${instanceId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.instance).toBeDefined();
      expect(detailRes.body.data.nodePath).toBeDefined();
    });
  });
});