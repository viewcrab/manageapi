/**
 * AI 接口频率限制守卫
 *
 * 防御刷量攻击：AI API 调用成本高（DeepSeek API 按 token 计费），
 * 必须限制每个用户的调用频率，防止恶意或异常的大量请求导致费用失控。
 *
 * 使用 Redis 存储限流数据，支持多实例部署，服务重启不丢失计数。
 *
 * 使用方式（在 controller 或 route handler 上加装饰器）：
 *   @UseGuards(AiRateLimitGuard)
 *
 * 默认：每个用户每分钟最多 10 次 AI 对话请求。
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  Logger,
  Inject,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private readonly logger = new Logger(AiRateLimitGuard.name);

  /** 每个用户每个窗口最多请求次数 */
  private readonly maxRequests: number;
  /** 时间窗口（秒） */
  private readonly windowSeconds: number;
  /** Redis key 前缀 */
  private readonly keyPrefix: string;

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {
    this.maxRequests = parseInt(
      process.env.AI_RATE_LIMIT_MAX_REQUESTS || '10',
      10,
    );
    this.windowSeconds = parseInt(
      process.env.AI_RATE_LIMIT_WINDOW_SECONDS || '60',
      10,
    );
    this.keyPrefix = process.env.AI_RATE_LIMIT_KEY_PREFIX || 'ai:ratelimit';
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const userId: string | undefined = request.user?.id;
    const ip =
      request.ip ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      'unknown';
    const key = userId
      ? `${this.keyPrefix}:user:${userId}`
      : `${this.keyPrefix}:ip:${ip}`;

    try {
      const current = await this.redis.get(key);

      if (!current) {
        await this.redis.set(key, '1', 'EX', this.windowSeconds);
        return true;
      }

      const count = parseInt(current, 10);

      if (count >= this.maxRequests) {
        const ttl = await this.redis.ttl(key);
        const remainingSeconds = ttl > 0 ? ttl : 1;

        this.logger.warn(
          `[RATE-LIMIT] key=${key} count=${count}/${this.maxRequests} ` +
            `window=${this.windowSeconds}s — 已拒绝，剩余 ${remainingSeconds}s 后重置`,
        );

        // ✅ 直接抛出 HttpException，不要被 catch 捕获
        throw new HttpException(
          {
            code: 429,
            success: false,
            message: `请求过于频繁，请 ${remainingSeconds} 秒后重试`,
            data: {
              retryAfter: remainingSeconds,
              limit: this.maxRequests,
              remaining: 0,
            },
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const newCount = await this.redis.incr(key);
      await this.redis.expire(key, this.windowSeconds);

      this.logger.debug(
        `[RATE-LIMIT] key=${key} count=${newCount}/${this.maxRequests} — 通过`,
      );

      return true;
    } catch (error) {
      // ✅ 如果是 HttpException，重新抛出（不处理）
      if (error instanceof HttpException) {
        throw error;
      }

      // ✅ 只有 Redis 异常时才走降级策略
      this.logger.error(
        `[RATE-LIMIT] Redis 操作失败: ${error.message}，采用降级策略允许通过`,
      );
      return true;
    }
  }
}
