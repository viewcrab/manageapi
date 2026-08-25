// common/utils/cache.util.ts
import { Injectable, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { AppLogger } from './logger.util';

/**
 * 通用 Redis 缓存工具
 *
 * 在 QuickCodeCacheService / QrLoginService 的 get→miss→查库→setex 模式之上，
 * 提炼为可复用的 getOrSet / del / delPattern。所有 Redis 操作均做容错降级：
 * 缓存故障不影响业务主流程（降级为直接查询数据库）。
 */
@Injectable()
export class CacheUtil {
  private readonly logger = new AppLogger(CacheUtil.name);
  private readonly DEFAULT_TTL = 3600; // 默认 1 小时

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  /** 读取缓存并反序列化；缓存缺失 / 故障时返回 null */
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redis.get(key);
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw) as T;
    } catch (error) {
      this.logger.warn(`[CacheUtil] 读取缓存失败: ${key} - ${error.message}`);
      return null;
    }
  }

  /** 写入缓存（序列化 + TTL）；Redis 故障时静默降级 */
  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    try {
      await this.redis.setex(
        key,
        ttlSeconds ?? this.DEFAULT_TTL,
        JSON.stringify(value),
      );
    } catch (error) {
      this.logger.warn(`[CacheUtil] 写入缓存失败: ${key} - ${error.message}`);
    }
  }

  /** 删除单个缓存 key */
  async del(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      this.logger.warn(`[CacheUtil] 删除缓存失败: ${key} - ${error.message}`);
    }
  }

  /**
   * 按模式批量删除缓存（KEYS + DEL），返回删除数量。
   * ⚠️ 生产大数据量下 KEYS 有阻塞风险，优先使用可枚举 key（前缀 + 业务 id）。
   */
  async delPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length === 0) {
        return 0;
      }
      const removed = await this.redis.del(...keys);
      this.logger.log(`[CacheUtil] 清除缓存模式: ${pattern} - ${removed} 个`);
      return removed;
    } catch (error) {
      this.logger.warn(
        `[CacheUtil] 批量删除缓存失败: ${pattern} - ${error.message}`,
      );
      return 0;
    }
  }

  /**
   * Read-Through 缓存读取：未命中时调用 loader 回源数据库并回写缓存。
   * Redis 故障时直接返回 loader 结果，不影响业务主流程。
   */
  async getOrSet<T>(
    key: string,
    loader: () => Promise<T>,
    ttlSeconds?: number,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await loader();
    await this.set(key, value, ttlSeconds);
    return value;
  }
}
