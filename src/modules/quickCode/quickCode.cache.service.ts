// modules/quickCode/quickCode.cache.service.ts
import { Injectable, Inject, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { QuickCodeService } from './quickCode.service';
import { QuickCode } from './quickCode.entity';

/**
 * 快码缓存服务
 * 将快码数据缓存到 Redis，减少数据库查询
 */
@Injectable()
export class QuickCodeCacheService {
  private readonly logger = new Logger(QuickCodeCacheService.name);
  private readonly CACHE_PREFIX = 'quickcode:group:';
  private readonly CACHE_TTL = 3600; // 1小时过期

  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
    private readonly quickCodeService: QuickCodeService,
  ) {}

  /**
   * 根据 groupValue 获取快码列表（优先从缓存读取）
   */
  async findByGroupValue(groupValue: string): Promise<QuickCode[]> {
    const cacheKey = `${this.CACHE_PREFIX}${groupValue}`;

    try {
      // 1. 尝试从 Redis 获取
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        this.logger.debug(`[QuickCodeCache] 命中缓存: ${groupValue}`);
        return JSON.parse(cached);
      }
    } catch (error) {
      this.logger.warn(`[QuickCodeCache] 读取缓存失败: ${error.message}`);
    }

    // 2. 缓存未命中，查询数据库
    this.logger.debug(`[QuickCodeCache] 缓存未命中，查询数据库: ${groupValue}`);
    const data = await this.quickCodeService.findByGroupValue(groupValue);

    // 3. 写入缓存（异步，不阻塞返回）
    try {
      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(data));
    } catch (error) {
      this.logger.warn(`[QuickCodeCache] 写入缓存失败: ${error.message}`);
    }

    return data;
  }

  /**
   * 批量获取多个快码组
   */
  async findByGroupValues(
    groupValues: string[],
  ): Promise<Map<string, QuickCode[]>> {
    const result = new Map<string, QuickCode[]>();
    const cacheKeys = groupValues.map((gv) => `${this.CACHE_PREFIX}${gv}`);

    // 批量从 Redis 获取
    try {
      const cachedValues = await this.redis.mget(...cacheKeys);

      const uncachedGroups: string[] = [];

      for (let i = 0; i < groupValues.length; i++) {
        const groupValue = groupValues[i];
        const cached = cachedValues[i];

        if (cached) {
          result.set(groupValue, JSON.parse(cached));
        } else {
          uncachedGroups.push(groupValue);
        }
      }

      // 查询未命中的快码组
      if (uncachedGroups.length > 0) {
        const dbResults = await Promise.all(
          uncachedGroups.map((gv) =>
            this.quickCodeService.findByGroupValue(gv),
          ),
        );

        for (let i = 0; i < uncachedGroups.length; i++) {
          const groupValue = uncachedGroups[i];
          const data = dbResults[i];
          result.set(groupValue, data);

          // 写入缓存
          const cacheKey = `${this.CACHE_PREFIX}${groupValue}`;
          try {
            await this.redis.setex(
              cacheKey,
              this.CACHE_TTL,
              JSON.stringify(data),
            );
          } catch (error) {
            this.logger.warn(
              `[QuickCodeCache] 批量写入缓存失败: ${groupValue}`,
            );
          }
        }
      }
    } catch (error) {
      // Redis 异常时，直接从数据库查询所有
      this.logger.warn(`[QuickCodeCache] 批量读取缓存失败，降级到数据库查询`);
      const dbResults = await Promise.all(
        groupValues.map((gv) => this.quickCodeService.findByGroupValue(gv)),
      );
      for (let i = 0; i < groupValues.length; i++) {
        result.set(groupValues[i], dbResults[i]);
      }
    }

    return result;
  }

  /**
   * 清除指定快码组的缓存
   */
  async clearCache(groupValue: string): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}${groupValue}`;
    await this.redis.del(cacheKey);
    this.logger.debug(`[QuickCodeCache] 清除缓存: ${groupValue}`);
  }

  /**
   * 清除所有快码缓存
   */
  async clearAllCache(): Promise<void> {
    const keys = await this.redis.keys(`${this.CACHE_PREFIX}*`);
    if (keys.length > 0) {
      await this.redis.del(...keys);
      this.logger.debug(`[QuickCodeCache] 清除所有缓存: ${keys.length} 个`);
    }
  }
}
