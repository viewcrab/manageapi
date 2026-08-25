// common/utils/metrics.util.spec.ts
import { MetricsService } from './metrics.util';

describe('MetricsService', () => {
  let metrics: MetricsService;

  beforeEach(() => {
    metrics = new MetricsService();
  });

  it('应该被定义', () => {
    expect(metrics).toBeDefined();
  });

  describe('record', () => {
    it('按状态码分组累计', () => {
      metrics.record('GET', '/api/hello', 200, 10);
      metrics.record('GET', '/api/hello', 404, 5);
      metrics.record('POST', '/api/blog/article/create', 500, 30);

      const output = metrics.renderPrometheus();
      expect(output).toContain('itv_http_requests_total{status="2xx"} 1');
      expect(output).toContain('itv_http_requests_total{status="4xx"} 1');
      expect(output).toContain('itv_http_requests_total{status="5xx"} 1');
    });

    it('按路由聚合 count / sum / max / errorCount', () => {
      metrics.record('GET', '/api/hello', 200, 10);
      metrics.record('GET', '/api/hello', 200, 30);
      metrics.record('GET', '/api/hello', 500, 100);

      const output = metrics.renderPrometheus();
      expect(output).toContain(
        'itv_http_route_requests_total{route="GET /api/hello"} 3',
      );
      expect(output).toContain(
        'itv_http_route_duration_seconds_sum{route="GET /api/hello"} 0.14',
      );
      expect(output).toContain(
        'itv_http_route_duration_seconds_max{route="GET /api/hello"} 0.1',
      );
    });

    it('耗时直方图按桶累计', () => {
      metrics.record('GET', '/api/a', 200, 10); // 10ms = 0.01s
      metrics.record('GET', '/api/b', 200, 2000); // 2000ms = 2s

      const output = metrics.renderPrometheus();
      expect(output).toContain(
        'itv_http_request_duration_seconds_bucket{le="0.01"} 1',
      );
      expect(output).toContain(
        'itv_http_request_duration_seconds_bucket{le="0.5"} 1',
      );
      expect(output).toContain(
        'itv_http_request_duration_seconds_bucket{le="2.5"} 2',
      );
      expect(output).toContain(
        'itv_http_request_duration_seconds_bucket{le="+Inf"} 2',
      );
      expect(output).toContain('itv_http_request_duration_seconds_count 2');
    });

    it('错误计数与全局耗时累加', () => {
      metrics.record('GET', '/api/a', 200, 10);
      metrics.record('GET', '/api/b', 503, 90);

      const output = metrics.renderPrometheus();
      expect(output).toContain('itv_http_errors_total 1');
      expect(output).toContain('itv_http_request_duration_seconds_sum 0.1');
    });
  });

  describe('renderPrometheus', () => {
    it('空状态也输出 HELP / TYPE 头与零值', () => {
      const output = metrics.renderPrometheus();
      expect(output).toContain('# TYPE itv_http_requests_total counter');
      expect(output).toContain(
        'itv_http_request_duration_seconds_bucket{le="+Inf"} 0',
      );
      expect(output).toContain('itv_process_uptime_seconds');
    });

    it('label 值中的特殊字符被转义', () => {
      metrics.record('GET', '/api/带"引号"', 200, 1);
      const output = metrics.renderPrometheus();
      expect(output).toContain('route="GET /api/带\\"引号\\""');
    });
  });

  describe('getUptimeSeconds', () => {
    it('返回非负运行时长', () => {
      expect(metrics.getUptimeSeconds()).toBeGreaterThanOrEqual(0);
    });
  });
});
