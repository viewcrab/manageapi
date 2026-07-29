// common/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

// 统一错误响应接口
export interface ErrorResponse {
  code: number;      // 业务状态码，负数表示错误
  success: false;    // 固定为 false
  message: string;   // 错误信息
  timestamp: string; // 时间戳
  path?: string;     // 请求路径（可选，方便调试）
  data?: null;       // 统一字段，保持与成功响应一致
}

// 辅助类型守卫
function hasMessageProperty(obj: any): obj is { message: string | string[] } {
  return obj !== null && typeof obj === 'object' && 'message' in obj;
}

@Catch() // 捕获所有异常
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    
    let status: number;
    let message: string;
    let code: number = -1; // 默认业务错误码

    // 处理 OPTIONS 请求（CORS 预检）
    if (request.method === 'OPTIONS') {
      return response.status(204).send();
    }

    // 如果是 NestJS 内置的 HttpException
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      // 处理 getResponse() 返回字符串或对象的情况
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

      // 如果异常中包含了自定义的 code，则使用它
      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const customCode = (exceptionResponse as any).code;
        if (typeof customCode === 'number') {
          code = customCode;
        }
      }

      // 根据 HTTP 状态码设置默认的业务错误码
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
          case HttpStatus.INTERNAL_SERVER_ERROR:
          default:
            code = -1;
        }
      }
    } else {
      // 非 HttpException（如数据库错误、未捕获异常等）
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      code = -1;
      message = '服务器内部错误，请稍后重试';
      console.error('未处理的异常:', exception);
    }

    // 构建统一错误响应
    const errorResponse: ErrorResponse = {
      code: code,
      success: false,
      message: message,
      timestamp: new Date().toISOString(),
      path: request.url,
      data: null,
    };

    // 记录日志（建议使用日志服务）
    console.error(`[${new Date().toISOString()}] ${request.method} ${request.url} - ${status}: ${message}`);

    response.status(status).json(errorResponse);
  }
}