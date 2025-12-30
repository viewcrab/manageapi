// common/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface ErrorResponse {
  code: number;
  success: false;
  message: string;
  timestamp: string;
  path: string;
}


// 辅助类型守卫
function hasMessageProperty(obj: any): obj is { message: string | string[] } {
  return obj !== null && typeof obj === 'object' && 'message' in obj;
}


@Catch() // 捕获所有异常（包括 HttpException 和非 HttpException）
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    let status: number;
    let message: string;

    // 如果是 NestJS 内置的 HttpException（如 UnauthorizedException, BadRequestException 等）
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      // 处理 getMessage() 返回字符串 or 对象的情况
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
    } else {
      // 非 HttpException（如数据库错误、未捕获异常等）
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = '服务器内部错误';
      console.error('未处理的异常:', exception); // 建议接入日志系统
    }

    const errorResponse: ErrorResponse = {
      code: status,
      success: false,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).json(errorResponse);
  }
}
