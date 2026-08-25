// common/utils/cache.util.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { CacheUtil } from './cache.util';

describe('CacheUtil', () => {
  let cache: CacheUtil;
  let redis: any;

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      setex: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      keys: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [CacheUtil, { provide: 'REDIS_CLIENT', useValue: redis }],
    }).compile();

    cache = module.get<CacheUtil>(CacheUtil);
  });

  it('应该被定义', () => {
    expect(cache).toBeDefined();
  });

  describe('get', () => {
    it('命中缓存时返回反序列化结果', async () => {
      redis.get.mockResolvedValue('{"id":1}');
      await expect(cache.get('k')).resolves.toEqual({ id: 1 });
      expect(redis.get).toHaveBeenCalledWith('k');
    });

    it('缓存缺失时返回 null', async () => {
      redis.get.mockResolvedValue(null);
      await expect(cache.get('k')).resolves.toBeNull();
    });

    it('Redis 故障时静默降级返回 null', async () => {
      redis.get.mockRejectedValue(new Error('redis down'));
      await expect(cache.get('k')).resolves.toBeNull();
    });
  });

  describe('set', () => {
    it('使用默认 TTL 写入', async () => {
      await cache.set('k', { id: 1 });
      expect(redis.setex).toHaveBeenCalledWith('k', 3600, '{"id":1}');
    });

    it('支持自定义 TTL', async () => {
      await cache.set('k', { id: 1 }, 60);
      expect(redis.setex).toHaveBeenCalledWith('k', 60, '{"id":1}');
    });

    it('Redis 故障时不抛出异常', async () => {
      redis.setex.mockRejectedValue(new Error('redis down'));
      await expect(cache.set('k', 1)).resolves.toBeUndefined();
    });
  });

  describe('del / delPattern', () => {
    it('del 删除单个 key', async () => {
      await cache.del('k');
      expect(redis.del).toHaveBeenCalledWith('k');
    });

    it('delPattern 无匹配 key 返回 0', async () => {
      redis.keys.mockResolvedValue([]);
      await expect(cache.delPattern('user:*')).resolves.toBe(0);
      expect(redis.del).not.toHaveBeenCalled();
    });

    it('delPattern 批量删除并返回数量', async () => {
      redis.keys.mockResolvedValue(['user:1', 'user:2']);
      redis.del.mockResolvedValue(2);
      await expect(cache.delPattern('user:*')).resolves.toBe(2);
      expect(redis.del).toHaveBeenCalledWith('user:1', 'user:2');
    });

    it('delPattern 故障时返回 0 不抛异常', async () => {
      redis.keys.mockRejectedValue(new Error('redis down'));
      await expect(cache.delPattern('user:*')).resolves.toBe(0);
    });
  });

  describe('getOrSet', () => {
    it('命中缓存时不调用 loader', async () => {
      redis.get.mockResolvedValue('{"id":1}');
      const loader = jest.fn();
      const result = await cache.getOrSet('k', loader, 60);
      expect(result).toEqual({ id: 1 });
      expect(loader).not.toHaveBeenCalled();
      expect(redis.setex).not.toHaveBeenCalled();
    });

    it('未命中时回源并回写缓存', async () => {
      redis.get.mockResolvedValue(null);
      const loader = jest.fn().mockResolvedValue({ id: 2 });
      const result = await cache.getOrSet('k', loader);
      expect(result).toEqual({ id: 2 });
      expect(loader).toHaveBeenCalledTimes(1);
      expect(redis.setex).toHaveBeenCalledWith('k', 3600, '{"id":2}');
    });

    it('缓存故障时仍回源，不影响业务', async () => {
      redis.get.mockRejectedValue(new Error('redis down'));
      const loader = jest.fn().mockResolvedValue('data');
      const result = await cache.getOrSet('k', loader);
      expect(result).toBe('data');
      expect(redis.setex).toHaveBeenCalledWith('k', 3600, '"data"');
    });
  });
});
