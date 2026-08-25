// common/interceptors/metrics.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from '@app/common/utils/metrics.util';

/**
 * 全局监控拦截器：统计每个请求的状态码、耗时与路由聚合指标。
 * 数据由 MetricsService 在内存聚合，GET /api/metrics 暴露为 Prometheus 文本格式。
 */
@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const method: string = request?.method ?? 'UNKNOWN';
    const route: string =
      request?.route?.path ?? request?.originalUrl ?? request?.url ?? 'unknown';
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.metrics.record(
            method,
            route,
            response?.statusCode ?? 200,
            Date.now() - start,
          ),
        error: (err: { status?: number }) =>
          this.metrics.record(
            method,
            route,
            err?.status ?? 500,
            Date.now() - start,
          ),
      }),
    );
  }
}
