import { Logger as NestLogger } from '@nestjs/common';
import { Request } from 'express';

/**
 * 统一业务日志工具
 *
 * 在 Nest 原生 Logger 之上提供三类语义化日志：
 * - request()：请求日志，携带 requestId（由 RequestLoggerMiddleware 注入）
 * - performance()：性能日志，>1s 自动告警
 * - business()：业务操作日志，含用户维度
 *
 * 旧版 src/utils/logger.ts 的 Logger 兼容类供存量代码使用，新代码统一用本类。
 */
export class AppLogger {
  private readonly logger: NestLogger;

  constructor(private readonly context: string) {
    this.logger = new NestLogger(context);
  }

  debug(message: string, ...optionalParams: any[]): void {
    this.logger.debug(message, ...optionalParams);
  }

  log(message: string, ...optionalParams: any[]): void {
    this.logger.log(message, ...optionalParams);
  }

  warn(message: string, ...optionalParams: any[]): void {
    this.logger.warn(message, ...optionalParams);
  }

  error(message: string, trace?: string, ...optionalParams: any[]): void {
    this.logger.error(message, trace, ...optionalParams);
  }

  /** 请求日志：自动携带 requestId 便于全链路追踪 */
  request(req: Request, message?: string): void {
    const requestId = req?.requestId || 'unknown';
    const url = req?.originalUrl || req?.url || 'unknown';
    this.logger.log(`[${requestId}] ${req?.method} ${url} - ${message || ''}`);
  }

  /** 性能日志：>1s 记 warn，否则记 debug */
  performance(message: string, durationMs: number): void {
    if (durationMs > 1000) {
      this.logger.warn(`[PERF] ${message} - ${durationMs}ms`);
    } else {
      this.logger.debug(`[PERF] ${message} - ${durationMs}ms`);
    }
  }

  /** 业务操作日志：记录模块、动作与操作人 */
  business(
    module: string,
    action: string,
    userId: string | undefined,
    data?: unknown,
  ): void {
    const suffix = data !== undefined ? ` - ${JSON.stringify(data)}` : '';
    this.logger.log(
      `[BIZ] ${module}.${action} - userId=${userId || 'anonymous'}${suffix}`,
    );
  }
}
