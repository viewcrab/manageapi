// common/utils/metrics.util.ts
import { Injectable } from '@nestjs/common';

/** 请求耗时直方图桶（秒），对齐 Prometheus 常用桶 */
const DURATION_BUCKETS_SECONDS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
] as const;

interface RouteMetric {
  count: number;
  totalDurationMs: number;
  maxDurationMs: number;
  errorCount: number;
}

/**
 * 轻量内存监控指标（Prometheus 文本格式）
 *
 * 不引入 prom-client 依赖，用 Map 累加器记录：
 * - 全局请求 / 错误计数（按状态码分组）
 * - 请求耗时直方图（累计桶，内存有界）
 * - 按路由的请求数 / 耗时和 / 最大耗时
 * 经 MetricsController 的 GET /api/metrics 暴露，供 Prometheus 抓取。
 */
@Injectable()
export class MetricsService {
  private readonly startTime = Date.now();
  private readonly statusCounts = new Map<string, number>();
  private readonly buckets = new Map<number, number>();
  private readonly routes = new Map<string, RouteMetric>();
  private readonly bucketValues: number[] = [...DURATION_BUCKETS_SECONDS];
  private totalDurationMs = 0;

  record(
    method: string,
    route: string,
    status: number,
    durationMs: number,
  ): void {
    // 1. 状态码分组计数（2xx / 3xx / 4xx / 5xx）
    const statusGroup = `${Math.floor(status / 100)}xx`;
    this.statusCounts.set(
      statusGroup,
      (this.statusCounts.get(statusGroup) ?? 0) + 1,
    );

    // 2. 全局耗时直方图（秒）
    const durationSeconds = durationMs / 1000;
    for (const bucket of this.bucketValues) {
      if (durationSeconds <= bucket) {
        this.buckets.set(bucket, (this.buckets.get(bucket) ?? 0) + 1);
      }
    }
    this.totalDurationMs += durationMs;

    // 3. 按路由聚合
    const key = `${method} ${route}`;
    const existing = this.routes.get(key);
    if (existing) {
      existing.count += 1;
      existing.totalDurationMs += durationMs;
      if (durationMs > existing.maxDurationMs) {
        existing.maxDurationMs = durationMs;
      }
      if (status >= 400) {
        existing.errorCount += 1;
      }
    } else {
      this.routes.set(key, {
        count: 1,
        totalDurationMs: durationMs,
        maxDurationMs: durationMs,
        errorCount: status >= 400 ? 1 : 0,
      });
    }
  }

  /** 进程运行时长（秒） */
  getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  /** 渲染 Prometheus 文本格式指标 */
  renderPrometheus(): string {
    const lines: string[] = [];

    const totalRequests = [...this.statusCounts.values()].reduce(
      (sum, count) => sum + count,
      0,
    );
    const successRequests =
      (this.statusCounts.get('2xx') ?? 0) + (this.statusCounts.get('3xx') ?? 0);
    const totalErrors = totalRequests - successRequests;

    lines.push('# HELP itv_http_requests_total HTTP 请求数（按状态码分组）');
    lines.push('# TYPE itv_http_requests_total counter');
    for (const [group, count] of this.statusCounts) {
      lines.push(`itv_http_requests_total{status="${group}"} ${count}`);
    }

    lines.push('# HELP itv_http_errors_total HTTP 错误请求数（4xx/5xx）');
    lines.push('# TYPE itv_http_errors_total counter');
    lines.push(`itv_http_errors_total ${totalErrors}`);

    lines.push('# HELP itv_process_uptime_seconds 进程运行时长（秒）');
    lines.push('# TYPE itv_process_uptime_seconds gauge');
    lines.push(`itv_process_uptime_seconds ${this.getUptimeSeconds()}`);

    lines.push('# HELP itv_http_request_duration_seconds HTTP 请求耗时（秒）');
    lines.push('# TYPE itv_http_request_duration_seconds histogram');
    for (const bucket of this.bucketValues) {
      lines.push(
        `itv_http_request_duration_seconds_bucket{le="${bucket}"} ${
          this.buckets.get(bucket) ?? 0
        }`,
      );
    }
    lines.push(
      `itv_http_request_duration_seconds_bucket{le="+Inf"} ${totalRequests}`,
    );
    lines.push(
      `itv_http_request_duration_seconds_sum ${this.totalDurationMs / 1000}`,
    );
    lines.push(`itv_http_request_duration_seconds_count ${totalRequests}`);

    lines.push('# HELP itv_http_route_requests_total 按路由统计的请求数');
    lines.push('# TYPE itv_http_route_requests_total counter');
    for (const [key, metric] of this.routes) {
      const safeRoute = this.escapeLabelValue(key);
      lines.push(
        `itv_http_route_requests_total{route="${safeRoute}"} ${metric.count}`,
      );
      lines.push(
        `itv_http_route_duration_seconds_sum{route="${safeRoute}"} ${
          metric.totalDurationMs / 1000
        }`,
      );
      lines.push(
        `itv_http_route_duration_seconds_max{route="${safeRoute}"} ${
          metric.maxDurationMs / 1000
        }`,
      );
    }

    return `${lines.join('\n')}\n`;
  }

  /** 转义 Prometheus label 值中的特殊字符 */
  private escapeLabelValue(value: string): string {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n');
  }
}
