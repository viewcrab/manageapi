// filter/http.exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { isProduction } from '@app/utils/logger';
import { ErrorCode } from '@app/common/constants/error-code.constant';
import { BaseResponseVo } from '@app/common/vo/base.vo';
import { AppLogger } from '@app/common/utils/logger.util';

function hasMessageProperty(obj: any): obj is { message: string | string[] } {
  return obj !== null && typeof obj === 'object' && 'message' in obj;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new AppLogger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;
    let code: number = ErrorCode.UNKNOWN_ERROR;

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

      if (code === (ErrorCode.UNKNOWN_ERROR as number)) {
        switch (status as HttpStatus) {
          case HttpStatus.BAD_REQUEST:
            code = ErrorCode.BAD_REQUEST;
            break;
          case HttpStatus.UNAUTHORIZED:
            code = ErrorCode.UNAUTHORIZED;
            break;
          case HttpStatus.FORBIDDEN:
            code = ErrorCode.FORBIDDEN;
            break;
          case HttpStatus.NOT_FOUND:
            code = ErrorCode.NOT_FOUND;
            break;
          case HttpStatus.CONFLICT:
            code = ErrorCode.CONFLICT;
            break;
          case HttpStatus.UNPROCESSABLE_ENTITY:
            code = ErrorCode.UNPROCESSABLE_ENTITY;
            break;
          case HttpStatus.TOO_MANY_REQUESTS:
            code = ErrorCode.TOO_MANY_REQUESTS;
            break;
          default:
            code = ErrorCode.UNKNOWN_ERROR;
        }
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      code = ErrorCode.UNKNOWN_ERROR;
      message = isProduction()
        ? '服务器内部错误，请稍后重试'
        : '服务器内部错误';

      // ✅ 生产环境只记录错误摘要，开发环境记录完整堆栈
      const requestId = request.requestId || 'unknown';
      if (isProduction()) {
        this.logger.error(
          `[${requestId}] [${request.method}] ${request.url} - 未捕获异常: ${String(exception)}`,
        );
      } else {
        this.logger.error(
          `[${requestId}] [${request.method}] ${request.url} - 未捕获异常:`,
          exception instanceof Error ? exception.stack : String(exception),
        );
      }
    }

    // ✅ 统一日志格式（生产环境不记录敏感信息）
    const logMessage = `[${request.requestId || 'unknown'}] [${request.method}] ${request.url} - ${status}: ${message}`;
    if (status >= 500) {
      this.logger.error(logMessage);
    } else if (status >= 400) {
      this.logger.warn(logMessage);
    } else {
      this.logger.debug(logMessage);
    }

    response
      .status(status)
      .json(BaseResponseVo.error(code, message, request.url));
  }
}
