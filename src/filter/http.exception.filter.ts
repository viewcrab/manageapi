// filter/http.exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { isProduction } from '@app/utils/logger';

export interface ErrorResponse {
  code: number;
  success: false;
  message: string;
  timestamp: string;
  path?: string;
  data?: null;
}

function hasMessageProperty(obj: any): obj is { message: string | string[] } {
  return obj !== null && typeof obj === 'object' && 'message' in obj;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;
    let code: number = -1;

    // 处理 OPTIONS 请求
    if (request.method === 'OPTIONS') {
      return response.status(204).send();
    }

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (hasMessageProperty(exceptionResponse)) {
        const msg = Array.isArray(exceptionResponse.message)
          ? exceptionResponse.message.join('; ')
          : exceptionResponse.message;
        message = msg || '请求失败';
      } else {
        message = '请求失败';
      }

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const customCode = (exceptionResponse as any).code;
        if (typeof customCode === 'number') {
          code = customCode;
        }
      }

      if (code === -1) {
        switch (status) {
          case HttpStatus.BAD_REQUEST:
            code = 400;
            break;
          case HttpStatus.UNAUTHORIZED:
            code = 401;
            break;
          case HttpStatus.FORBIDDEN:
            code = 403;
            break;
          case HttpStatus.NOT_FOUND:
            code = 404;
            break;
          case HttpStatus.CONFLICT:
            code = 409;
            break;
          case HttpStatus.UNPROCESSABLE_ENTITY:
            code = 422;
            break;
          case HttpStatus.TOO_MANY_REQUESTS:
            code = 429;
            break;
          default:
            code = -1;
        }
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      code = -1;
      message = isProduction()
        ? '服务器内部错误，请稍后重试'
        : '服务器内部错误';
      
      // ✅ 生产环境只记录错误摘要，开发环境记录完整堆栈
      if (isProduction()) {
        this.logger.error(
          `[${request.method}] ${request.url} - 未捕获异常: ${exception}`,
        );
      } else {
        this.logger.error(
          `[${request.method}] ${request.url} - 未捕获异常:`,
          exception instanceof Error ? exception.stack : String(exception),
        );
      }
    }

    // ✅ 统一日志格式（生产环境不记录敏感信息）
    const logMessage = `[${request.method}] ${request.url} - ${status}: ${message}`;
    if (status >= 500) {
      this.logger.error(logMessage);
    } else if (status >= 400) {
      this.logger.warn(logMessage);
    } else {
      this.logger.debug(logMessage);
    }

    const errorResponse: ErrorResponse = {
      code: code,
      success: false,
      message: message,
      timestamp: new Date().toISOString(),
      path: request.url,
      data: null,
    };

    response.status(status).json(errorResponse);
  }
}