// common/interceptors/transform.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { isProduction } from '@app/utils/logger';
import { BaseResponseVo } from '@app/common/vo/base.vo';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TransformInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const startTime = Date.now();

    // ✅ 记录请求开始（开发环境调试用）
    if (!isProduction()) {
      this.logger.debug(
        `[REQ] ${request.method} ${request.url} - ${request.ip || 'unknown'}`,
      );
    }

    return next.handle().pipe(
      tap({
        next: (data) => {
          // ✅ 记录请求完成（慢请求警告）
          const duration = Date.now() - startTime;
          if (duration > 1000) {
            this.logger.warn(
              `[SLOW] ${request.method} ${request.url} - ${duration}ms`,
            );
          } else if (!isProduction() && duration > 100) {
            this.logger.debug(
              `[RES] ${request.method} ${request.url} - ${duration}ms`,
            );
          }
        },
        error: (error) => {
          // 错误由 HttpExceptionFilter 处理，这里只记录
          const duration = Date.now() - startTime;
          this.logger.error(
            `[ERR] ${request.method} ${request.url} - ${duration}ms - ${error.message}`,
          );
        },
      }),
      // ✅ 统一响应包装：{ code, success, message, data, timestamp }
      map((data) => BaseResponseVo.success(data)),
    );
  }
}
