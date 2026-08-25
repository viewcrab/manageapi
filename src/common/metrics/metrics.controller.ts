// common/metrics/metrics.controller.ts
import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '@app/common/decorators/public.decorator';
import { MetricsService } from '@app/common/utils/metrics.util';

/**
 * 监控指标端点：GET /api/metrics
 * 用 @Res() 直写 Prometheus 文本格式，绕过全局 TransformInterceptor（与
 * ai.controller 流式响应同策略，否则纯文本会被包一层 JSON）。
 */
@ApiTags('监控')
@Public()
@Controller('api/metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @ApiOperation({ summary: 'Prometheus 指标（文本格式）' })
  getMetrics(@Res() res: Response): void {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(this.metrics.renderPrometheus());
  }
}
