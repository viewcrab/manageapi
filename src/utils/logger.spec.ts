// utils/logger.spec.ts
import { getLogLevels, isProduction, isDevelopment, Logger } from './logger';

describe('Logger 工具测试', () => {
  // ✅ 在每个测试前重置环境变量
  beforeEach(() => {
    jest.resetModules();
    // 清除所有环境变量
    delete process.env.NODE_ENV;
    delete process.env.LOG_LEVEL;
  });

  describe('getLogLevels', () => {
    it('开发环境默认返回 debug 级别', () => {
      process.env.NODE_ENV = 'development';
      const levels = getLogLevels();
      expect(levels).toContain('debug');
      expect(levels).toContain('log');
      expect(levels).toContain('warn');
    });

    it('生产环境默认返回 warn 级别', () => {
      // ✅ 明确设置 NODE_ENV 为 production
      process.env.NODE_ENV = 'production';
      // ✅ 确保 LOG_LEVEL 没有被设置
      delete process.env.LOG_LEVEL;
      
      const levels = getLogLevels();
      expect(levels).toContain('warn');
      expect(levels).toContain('error');
      expect(levels).toContain('fatal');
      expect(levels).not.toContain('debug');
      expect(levels).not.toContain('log');
    });

    it('LOG_LEVEL 环境变量可以覆盖默认值', () => {
      process.env.LOG_LEVEL = 'error';
      const levels = getLogLevels();
      expect(levels).toContain('error');
      expect(levels).toContain('fatal');
      expect(levels).not.toContain('log');
    });
  });

  describe('isProduction', () => {
    it('NODE_ENV=production 时返回 true', () => {
      process.env.NODE_ENV = 'production';
      expect(isProduction()).toBe(true);
    });

    it('NODE_ENV=development 时返回 false', () => {
      process.env.NODE_ENV = 'development';
      expect(isProduction()).toBe(false);
    });
  });

  describe('isDevelopment', () => {
    it('NODE_ENV=development 时返回 true', () => {
      process.env.NODE_ENV = 'development';
      expect(isDevelopment()).toBe(true);
    });

    it('NODE_ENV=production 时返回 false', () => {
      process.env.NODE_ENV = 'production';
      expect(isDevelopment()).toBe(false);
    });
  });

  describe('Logger 类', () => {
    it('应该创建带上下文的 Logger 实例', () => {
      const logger = new Logger('TestContext');
      expect(logger).toBeInstanceOf(Logger);
    });

    it('应该能记录日志', () => {
      const logger = new Logger('TestContext');
      expect(() => logger.log('test message')).not.toThrow();
    });
  });
});