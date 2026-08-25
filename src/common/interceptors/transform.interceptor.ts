// common/interceptors/transform.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { BaseResponseVo } from '@app/common/vo/base.vo';
import { AppLogger } from '@app/common/utils/logger.util';

/**
 * 全局响应包装拦截器：把控制器返回值统一包装为
 * `{ code: 200, success: true, message, data, timestamp }`。
 *
 * 请求开始/结束/慢请求日志由 RequestLoggerMiddleware 负责，本拦截器只保留
 * 错误日志（能拿到原始 error.message），避免重复记录。
 */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  private readonly logger = new AppLogger(TransformInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    return next.handle().pipe(
      tap({
        error: (error) => {
          // 错误响应由 HttpExceptionFilter 统一处理，这里只记录原始错误便于排查
          const requestId = request?.requestId || 'unknown';
          this.logger.error(
            `[${requestId}] ${request?.method} ${request?.url} - ${error.message}`,
            error?.stack,
          );
        },
      }),
      // ✅ 统一响应包装：{ code, success, message, data, timestamp }
      map((data) => BaseResponseVo.success(data)),
    );
  }
}
