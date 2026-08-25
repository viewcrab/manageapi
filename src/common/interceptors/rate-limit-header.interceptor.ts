import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import Redis from 'ioredis';

/**
 * 限流信息响应头拦截器
 *
 * 在响应头中添加：
 * - X-RateLimit-Limit: 窗口内最大请求数
 * - X-RateLimit-Remaining: 剩余请求数
 * - X-RateLimit-Reset: 重置时间（秒级时间戳）
 *
 * 符合 RESTful API 最佳实践（RFC 6585）
 *
 * 使用方式：
 *   @UseInterceptors(RateLimitHeaderInterceptor)
 */
@Injectable()
export class RateLimitHeaderInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RateLimitHeaderInterceptor.name);
  private readonly maxRequests: number;
  private readonly keyPrefix: string;

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {
    this.maxRequests = parseInt(
      process.env.AI_RATE_LIMIT_MAX_REQUESTS || '10',
      10,
    );
    this.keyPrefix = process.env.AI_RATE_LIMIT_KEY_PREFIX || 'ai:ratelimit';
  }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // 获取用户标识（与 AiRateLimitGuard 保持一致）
    const userId = request.user?.id;
    const ip =
      request.ip ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      'unknown';
    const key = userId
      ? `${this.keyPrefix}:user:${userId}`
      : `${this.keyPrefix}:ip:${ip}`;

    return next.handle().pipe(
      tap({
        next: async () => {
          try {
            const [count, ttl] = await Promise.all([
              this.redis.get(key),
              this.redis.ttl(key),
            ]);

            const currentCount = count ? parseInt(count, 10) : 0;
            const remaining = Math.max(0, this.maxRequests - currentCount);
            const resetTime = ttl > 0 ? Math.floor(Date.now() / 1000) + ttl : 0;

            response.setHeader('X-RateLimit-Limit', String(this.maxRequests));
            response.setHeader('X-RateLimit-Remaining', String(remaining));
            response.setHeader('X-RateLimit-Reset', String(resetTime));
          } catch (error) {
            // 限流头设置失败不影响业务
            this.logger.debug(`设置限流响应头失败: ${error.message}`);
          }
        },
        error: () => {
          // 请求失败时不设置限流头
        },
      }),
    );
  }
}
