// utils/logger.ts
import { Logger as NestLogger, LoggerService } from '@nestjs/common';

/**
 * 日志级别枚举
 */
export enum LogLevel {
  DEBUG = 'debug',
  VERBOSE = 'verbose',
  LOG = 'log',
  WARN = 'warn',
  ERROR = 'error',
  FATAL = 'fatal',
}

/**
 * 日志级别配置
 * 从环境变量读取，默认 production 只输出 warn 以上级别
 */
export const getLogLevels = (): LogLevel[] => {
  const env = process.env.NODE_ENV || 'development';
  const logLevel =
    process.env.LOG_LEVEL || (env === 'production' ? 'warn' : 'debug');

  const levelMap: Record<string, LogLevel[]> = {
    debug: [
      LogLevel.DEBUG,
      LogLevel.VERBOSE,
      LogLevel.LOG,
      LogLevel.WARN,
      LogLevel.ERROR,
      LogLevel.FATAL,
    ],
    verbose: [
      LogLevel.VERBOSE,
      LogLevel.LOG,
      LogLevel.WARN,
      LogLevel.ERROR,
      LogLevel.FATAL,
    ],
    log: [LogLevel.LOG, LogLevel.WARN, LogLevel.ERROR, LogLevel.FATAL],
    warn: [LogLevel.WARN, LogLevel.ERROR, LogLevel.FATAL],
    error: [LogLevel.ERROR, LogLevel.FATAL],
    fatal: [LogLevel.FATAL],
  };

  return levelMap[logLevel] || levelMap.warn;
};

/**
 * 创建带上下文的 Logger 实例
 * 所有模块统一使用此方法创建 Logger
 */
export const createLogger = (context: string): NestLogger => {
  return new NestLogger(context);
};

/**
 * 获取当前环境是否为生产环境
 */
export const isProduction = (): boolean => {
  return process.env.NODE_ENV === 'production';
};

/**
 * 获取当前环境是否为开发环境
 */
export const isDevelopment = (): boolean => {
  return process.env.NODE_ENV === 'development';
};

/**
 * 通用日志工具类（兼容旧代码）
 */
export class Logger {
  private logger: NestLogger;

  constructor(private context: string) {
    this.logger = new NestLogger(context);
  }

  debug(message: string, ...optionalParams: any[]): void {
    this.logger.debug(message, ...optionalParams);
  }

  verbose(message: string, ...optionalParams: any[]): void {
    this.logger.verbose(message, ...optionalParams);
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

  fatal(message: string, trace?: string, ...optionalParams: any[]): void {
    this.logger.fatal(message, trace, ...optionalParams);
  }

  // 特殊：记录请求日志（带请求信息）
  request(req: any, message: string, ...optionalParams: any[]): void {
    const requestId = req?.id || req?.headers?.['x-request-id'] || 'unknown';
    const method = req?.method || 'UNKNOWN';
    const url = req?.url || req?.originalUrl || 'unknown';
    this.logger.log(
      `[${requestId}] ${method} ${url} - ${message}`,
      ...optionalParams,
    );
  }

  // 特殊：记录性能日志
  performance(
    message: string,
    durationMs: number,
    ...optionalParams: any[]
  ): void {
    this.logger.log(`[PERF] ${message} - ${durationMs}ms`, ...optionalParams);
  }
}
