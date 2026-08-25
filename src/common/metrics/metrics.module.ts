// common/metrics/metrics.module.ts
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MetricsController } from './metrics.controller';
import { MetricsService } from '@app/common/utils/metrics.util';
import { MetricsInterceptor } from '@app/common/interceptors/metrics.interceptor';

/**
 * 监控模块：注册全局 MetricsInterceptor 统计请求指标，
 * 并提供 GET /api/metrics 暴露 Prometheus 文本格式数据。
 */
@Module({
  controllers: [MetricsController],
  providers: [
    MetricsService,
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor },
  ],
})
export class MetricsModule {}
