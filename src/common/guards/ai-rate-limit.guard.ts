/**
 * AI 接口频率限制守卫
 *
 * 防御刷量攻击：AI API 调用成本高（DeepSeek API 按 token 计费），
 * 必须限制每个用户的调用频率，防止恶意或异常的大量请求导致费用失控。
 *
 * 使用方式（在 controller 或 route handler 上加装饰器）：
 *   @UseGuards(AiRateLimitGuard)
 *
 * 默认：每个用户每分钟最多 10 次 AI 对话请求，每 5 分钟清理一次过期记录。
 */

import { Injectable, CanActivate, ExecutionContext, Logger } from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number; // 窗口重置时间戳 (ms)
}

@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private readonly logger = new Logger(AiRateLimitGuard.name);

  /** 每个用户每个窗口最多请求次数 */
  private readonly maxRequests = 10;
  /** 时间窗口（毫秒） */
  private readonly windowMs = 60_000; // 1 分钟
  /** 过期记录清理间隔（毫秒） */
  private readonly cleanupIntervalMs = 300_000; // 5 分钟

  /** 内存存储：key → { count, resetAt } */
  private readonly store = new Map<string, RateLimitEntry>();
  private cleanupTimer: NodeJS.Timeout | null = null;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    // 优先用 JWT 用户 ID 作为限流 key，未登录用 IP fallback
    const userId: string | undefined = (request.user as any)?.id;
    const ip =
      request.ip ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      'unknown';
    const key = userId ? `user:${userId}` : `ip:${ip}`;

    const now = Date.now();
    const entry = this.store.get(key);

    // 窗口已过期 → 重置计数
    if (!entry || now >= entry.resetAt) {
      this.store.set(key, { count: 1, resetAt: now + this.windowMs });
      this.ensureCleanup();
      return true;
    }

    // 窗口内计数 +1
    entry.count++;

    if (entry.count > this.maxRequests) {
      this.logger.warn(
        `[RATE-LIMIT] key=${key} count=${entry.count}/${this.maxRequests} ` +
          `window=${this.windowMs}ms — 已拒绝`,
      );
      return false;
    }

    return true;
  }

  /** 定期清理过期记录（惰性启动：首次 set 时触发） */
  private ensureCleanup() {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store) {
        if (now >= entry.resetAt) {
          this.store.delete(key);
        }
      }
      // 全部清完则停掉定时器
      if (this.store.size === 0 && this.cleanupTimer) {
        clearInterval(this.cleanupTimer);
        this.cleanupTimer = null;
      }
    }, this.cleanupIntervalMs);
    // 允许进程退出（不阻塞）
    if (this.cleanupTimer && typeof this.cleanupTimer === 'object') {
      this.cleanupTimer.unref?.();
    }
  }
}
