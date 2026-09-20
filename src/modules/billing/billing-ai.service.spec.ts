/**
 * BillingAiService（aiapi 代理）单测。
 *
 * 这里守的是**契约**，不是实现细节：
 *  - 请求：multipart 的字段名/文件名/mime、不手写 Content-Type、分类顺序、now 是数字串；
 *  - 响应：BillAiParseVo 的键一个不多一个不少（aiapi 的新字段不能漏进 weiapp 契约），
 *    amount 缺省时不能出现这个键；
 *  - 错误：状态码映射（尤其 401 → 503，透传会把已登录用户踢出登录）。
 */
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BillingAiService } from './billing-ai.service';
import { BillingCategoryRepository } from './billing-category.repository';

/** aiapi 的完整成功响应（多带几个 weiapp 契约里没有的字段，验证白名单） */
const AI_OK = {
  amount: 128.5,
  type: 'OUTPUT',
  billingTime: 1789000000,
  categoryId: 'sys-food',
  categoryName: '餐饮',
  desc: '永辉超市',
  source: 'asr', // 故意写错：service 必须按本地判定，不信上游
  confidence: 'high',
  warnings: [],
  rawText: '微信支付\n¥128.50',
  engine: 'llm', // 内部字段，绝不能出现在 VO 里
  requestId: 'abc-123',
};

const VO_KEYS = [
  'amount',
  'type',
  'billingTime',
  'categoryId',
  'categoryName',
  'desc',
  'source',
  'confidence',
  'warnings',
  'rawText',
];

function fileOf(
  content = 'fake-bytes',
  mimetype = 'image/png',
  originalname = 'receipt.png',
): Express.Multer.File {
  return {
    buffer: Buffer.from(content),
    mimetype,
    originalname,
    size: Buffer.byteLength(content),
  } as Express.Multer.File;
}

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: String(status),
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

describe('BillingAiService', () => {
  let service: BillingAiService;
  let repo: any;
  let fetchMock: jest.Mock;

  beforeEach(async () => {
    repo = {
      findSystemEnabled: jest
        .fn()
        .mockResolvedValue([{ id: 'sys-food', name: '餐饮' }]),
      findUserEnabled: jest
        .fn()
        .mockResolvedValue([{ id: 'my-pet', name: '宠物' }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingAiService,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: unknown) =>
              ({
                AI_API_URL: 'http://aiapi.test:8000',
                AI_INTERNAL_KEY: 'internal-secret',
              })[key] ?? def,
          },
        },
        { provide: BillingCategoryRepository, useValue: repo },
      ],
    }).compile();

    service = module.get(BillingAiService);

    fetchMock = jest.fn().mockResolvedValue(jsonResponse(200, AI_OK));
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => jest.restoreAllMocks());

  /** 取出发出去的请求（url + init）；一个用例里调了两次时取最后一次 */
  function sent() {
    const calls = fetchMock.mock.calls;
    const [url, init] = calls[calls.length - 1];
    return { url: url as string, init: init as RequestInit };
  }

  describe('请求组装', () => {
    it('转发到 aiapi 的对应路由，并带上用户与内部密钥', async () => {
      await service.parseImage(fileOf(), 'user-1');
      const first = sent();
      expect(first.url).toBe('http://aiapi.test:8000/api/bill/parse-image');
      expect(first.init.method).toBe('POST');
      expect(first.init.headers).toMatchObject({
        'X-User-Id': 'user-1',
        'X-Ai-Internal-Key': 'internal-secret',
      });

      await service.parseVoice(fileOf('x', 'audio/wav', 'r.wav'), 'user-1');
      const second = sent();
      expect(second.url).toBe('http://aiapi.test:8000/api/bill/parse-voice');
    });

    it('不手写 Content-Type（boundary 由 undici 自己填）', async () => {
      await service.parseImage(fileOf(), 'user-1');
      const headers = sent().init.headers as Record<string, string>;
      expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain(
        'content-type',
      );
    });

    it('multipart 字段：file（保原名与 mime）+ categories + now', async () => {
      await service.parseVoice(
        fileOf('audio!', 'audio/m4a', 'record.m4a'),
        'u',
      );

      const form = sent().init.body as FormData;
      const file = form.get('file') as File;
      expect(file.name).toBe('record.m4a');
      expect(file.type).toBe('audio/m4a');
      expect(await file.text()).toBe('audio!');

      // 顺序即优先级：公共分类在前，私有在后
      expect(JSON.parse(form.get('categories') as string)).toEqual([
        { id: 'sys-food', name: '餐饮' },
        { id: 'my-pet', name: '宠物' },
      ]);

      const now = form.get('now') as string;
      expect(now).toMatch(/^[0-9]+$/);
      expect(
        Math.abs(Number(now) - Math.floor(Date.now() / 1000)),
      ).toBeLessThan(5);
    });

    it('分类表按用户查（本人私有分类带上了）', async () => {
      await service.parseImage(fileOf(), 'user-42');
      expect(repo.findUserEnabled).toHaveBeenCalledWith('user-42');
    });
  });

  describe('响应映射', () => {
    it('只输出 BillAiParseVo 的键（engine 等内部字段不透传）', async () => {
      const vo = await service.parseImage(fileOf(), 'u');

      expect(Object.keys(vo).sort()).toEqual([...VO_KEYS].sort());
      expect((vo as any).engine).toBeUndefined();
      expect((vo as any).requestId).toBeUndefined();
      expect(vo).toMatchObject({
        amount: 128.5,
        type: 'OUTPUT',
        billingTime: 1789000000,
        categoryId: 'sys-food',
        categoryName: '餐饮',
        desc: '永辉超市',
        confidence: 'high',
        warnings: [],
        rawText: '微信支付\n¥128.50',
      });
    });

    it('source 由本地判定，不信上游', async () => {
      // AI_OK 里写的是 asr
      expect((await service.parseImage(fileOf(), 'u')).source).toBe('ocr');
      expect(
        (await service.parseVoice(fileOf('x', 'audio/wav', 'r.wav'), 'u'))
          .source,
      ).toBe('asr');
    });

    it('amount 缺省时不带这个键（前端据此保留用户已输入的值）', async () => {
      // Partial：AI_OK 的字段都是必填的，直接 delete 会被 TS 拦下来
      const noAmount: Partial<typeof AI_OK> = { ...AI_OK };
      delete noAmount.amount;
      fetchMock.mockResolvedValue(jsonResponse(200, noAmount));

      const vo = await service.parseImage(fileOf(), 'u');

      expect('amount' in vo).toBe(false);
      expect(vo.categoryId).toBe('sys-food'); // 其他字段照旧
    });

    it('amount 不是有限数字时也不带上', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(200, { ...AI_OK, amount: null }),
      );
      expect('amount' in (await service.parseImage(fileOf(), 'u'))).toBe(false);
    });

    it('上游字段类型不对时给安全兜底（不崩、不污染契约）', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(200, {
          type: 'WEIRD',
          billingTime: 'yesterday',
          categoryId: 123,
          categoryName: null,
          desc: null,
          confidence: 'maybe',
          warnings: ['没识别出金额，请手动填写', 42],
          rawText: null,
        }),
      );

      const vo = await service.parseImage(fileOf(), 'u');

      expect(vo.type).toBe('OUTPUT');
      expect(vo.categoryId).toBeNull();
      expect(vo.categoryName).toBeNull();
      expect(vo.desc).toBe('');
      expect(vo.confidence).toBe('low');
      expect(vo.warnings).toEqual(['没识别出金额，请手动填写']);
      expect(vo.rawText).toBe('');
      expect(
        Math.abs(vo.billingTime - Math.floor(Date.now() / 1000)),
      ).toBeLessThan(5);
    });
  });

  describe('错误映射', () => {
    const cases: Array<[number, unknown, any]> = [
      [
        400,
        { detail: '图片里没识别到文字，换一张更清晰的图试试' },
        BadRequestException,
      ],
      [429, { detail: '请求过于频繁，请稍后再试' }, HttpException],
      [
        502,
        { detail: '图片识别服务鉴权失败（AuthFailure），请检查腾讯云密钥配置' },
        BadGatewayException,
      ],
      [
        503,
        { detail: '识别服务未配置（缺少腾讯云密钥），请联系管理员' },
        ServiceUnavailableException,
      ],
    ];

    it.each(cases)('HTTP %s → %s', async (status, body, expected) => {
      fetchMock.mockResolvedValue(jsonResponse(status, body));
      await expect(service.parseImage(fileOf(), 'u')).rejects.toBeInstanceOf(
        expected,
      );
    });

    it('400 的用户可见文案原样透传', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(400, { detail: '没听清，请靠近麦克风再说一次' }),
      );
      await expect(
        service.parseVoice(fileOf('x', 'audio/wav', 'r.wav'), 'u'),
      ).rejects.toThrow('没听清，请靠近麦克风再说一次');
    });

    it('上游 401 映射成 503（透传 401 会把已登录用户踢出登录）', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(401, { detail: '内部密钥无效' }),
      );

      const err = await service.parseImage(fileOf(), 'u').catch((e) => e);

      expect(err).toBeInstanceOf(ServiceUnavailableException);
      expect(err.getStatus()).toBe(503);
      // 「内部密钥无效」只进日志：用户改不了这个配置，看到只会以为是自己坏了
      expect(err.message).toBe('识别服务暂时不可用，请稍后重试');
    });

    it('未知状态码与 FastAPI 的 422 都收敛成 502，不带内部细节', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(500, { detail: 'traceback...' }),
      );
      await expect(service.parseImage(fileOf(), 'u')).rejects.toBeInstanceOf(
        BadGatewayException,
      );

      // 422 的 detail 是对象数组，不能塞进 message
      fetchMock.mockResolvedValue(
        jsonResponse(422, { detail: [{ loc: ['body'] }] }),
      );
      const err = await service.parseImage(fileOf(), 'u').catch((e) => e);
      expect(err).toBeInstanceOf(BadGatewayException);
      expect(err.message).toBe('识别服务暂时不可用，请稍后重试');
    });

    it('非 JSON 响应（中间网关截了）→ 502', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as unknown as Response);

      await expect(service.parseImage(fileOf(), 'u')).rejects.toBeInstanceOf(
        BadGatewayException,
      );
    });

    it('aiapi 没起来 / 超时 → 503，消息里不含 URL 与堆栈', async () => {
      const refused = Object.assign(new Error('fetch failed'), {
        cause: { code: 'ECONNREFUSED' },
      });
      fetchMock.mockRejectedValue(refused);

      const err = await service.parseImage(fileOf(), 'u').catch((e) => e);

      expect(err).toBeInstanceOf(ServiceUnavailableException);
      expect(err.message).toBe('识别服务暂时不可用，请稍后重试');
      expect(err.message).not.toContain('aiapi.test');
      expect(err.message).not.toContain('ECONNREFUSED');
    });

    it('转发带 45s 超时（要小于 weiapp 的 60s）', async () => {
      await service.parseImage(fileOf(), 'u');
      expect(sent().init.signal).toBeInstanceOf(AbortSignal);
    });
  });
});
