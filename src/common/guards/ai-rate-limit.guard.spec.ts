// src/common/guards/ai-rate-limit.guard.spec.ts
import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { AiRateLimitGuard } from './ai-rate-limit.guard';

describe('AiRateLimitGuard', () => {
  let guard: AiRateLimitGuard;
  let mockRedis: any;

  const createMockContext = (
    userId?: string,
    ip?: string,
  ): ExecutionContext => {
    const request = {
      user: userId ? { id: userId } : undefined,
      ip: ip || '127.0.0.1',
      connection: { remoteAddress: '127.0.0.1' },
      socket: { remoteAddress: '127.0.0.1' },
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
    } as ExecutionContext;
  };

  beforeEach(() => {
    // ✅ 每个测试重新创建 mock 对象
    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      incr: jest.fn(),
      expire: jest.fn(),
      ttl: jest.fn(),
    };
    guard = new AiRateLimitGuard(mockRedis);
  });

  it('应该被定义', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    it('请求次数超过限制时应该抛出 429 异常', async () => {
      // ✅ 直接在 mockRedis 上设置返回值
      mockRedis.get.mockResolvedValue('10');
      mockRedis.ttl.mockResolvedValue(30);

      const context = createMockContext('user-123');

      let error: any = null;
      try {
        await guard.canActivate(context);
      } catch (e) {
        error = e;
      }

      // ✅ 验证 mock 被调用
      expect(mockRedis.get).toHaveBeenCalled();
      expect(mockRedis.ttl).toHaveBeenCalled();

      expect(error).toBeInstanceOf(HttpException);
      expect(error.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    });

    it('Redis 异常时应该采用降级策略允许通过', async () => {
      // ✅ 模拟 Redis 抛出异常
      mockRedis.get.mockRejectedValue(new Error('Redis connection failed'));

      const result = await guard.canActivate(createMockContext('user-123'));

      expect(result).toBe(true);
    });
  });
});
