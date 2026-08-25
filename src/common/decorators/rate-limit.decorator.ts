import { SetMetadata } from '@nestjs/common';

/**
 * 限流配置元数据键
 */
export const RATE_LIMIT_KEY = 'rate_limit';

/**
 * 限流配置接口
 */
export interface RateLimitConfig {
  /** 最大请求数 */
  maxRequests?: number;
  /** 时间窗口（秒） */
  windowSeconds?: number;
  /** 是否跳过限流（用于白名单） */
  skip?: boolean;
}

/**
 * 自定义限流装饰器
 *
 * 使用方式：
 *   @RateLimit({ maxRequests: 20, windowSeconds: 60 })
 *   @Post('/chat')
 *   async chat() { ... }
 *
 *   @RateLimit({ skip: true }) // 跳过限流
 *   @Post('/webhook')
 *   async webhook() { ... }
 */
export const RateLimit = (config: RateLimitConfig) =>
  SetMetadata(RATE_LIMIT_KEY, config);
