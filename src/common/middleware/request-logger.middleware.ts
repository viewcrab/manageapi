import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { AppLogger } from '@app/common/utils/logger.util';

/**
 * 请求日志中间件
 *
 * 职责：
 * 1. 生成/透传 requestId（上游 x-request-id 或随机 UUID），挂到 req.requestId 供全链路使用
 * 2. 记录请求开始 / 结束（含状态码与耗时）
 * 3. 慢请求（>1s）自动告警（AppLogger.performance）
 *
 * 挂载后替代了 TransformInterceptor 中的 REQ/RES/SLOW 日志，避免重复记录。
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new AppLogger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const requestId = (req.headers['x-request-id'] as string) || randomUUID();
    req.requestId = requestId;
    const startTime = Date.now();

    this.logger.request(req, '开始');

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const status = res.statusCode;
      const base = `[${requestId}] ${req.method} ${req.originalUrl} - ${status}`;

      if (status >= 500) {
        this.logger.error(`${base} - ${duration}ms`);
      } else if (status >= 400) {
        this.logger.warn(`${base} - ${duration}ms`);
      } else {
        this.logger.log(`${base} - ${duration}ms`);
      }

      // 慢请求告警（>1s）
      this.logger.performance(`${req.method} ${req.originalUrl}`, duration);
    });

    next();
  }
}
