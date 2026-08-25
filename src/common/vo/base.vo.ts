import { ErrorCode } from '@app/common/constants/error-code.constant';

/**
 * 统一响应包装 VO
 *
 * 成功：`{ code: 200, success: true, message, data, timestamp }`
 * 错误：`{ code, success: false, message, data: null, timestamp, path }`
 *
 * 由全局 WrapResponseInterceptor / HttpExceptionFilter 自动生成，
 * 控制器与 Service 只需返回业务数据本身。
 */
export class BaseResponseVo<T> {
  /** 业务码，成功恒为 200 */
  code: number;

  /** 是否成功 */
  success: boolean;

  /** 提示信息 */
  message: string;

  /** 业务数据；无返回值时兜底为 null（保留 data key） */
  data: T | null;

  /** 秒级时间戳 */
  timestamp: number;

  /** 仅错误响应携带，便于前端定位问题接口 */
  path?: string;

  /** 包装成功响应 */
  static success<T>(data: T, message = 'success'): BaseResponseVo<T> {
    return {
      code: ErrorCode.SUCCESS,
      success: true,
      message,
      data: data ?? null,
      timestamp: Math.floor(Date.now() / 1000),
    };
  }

  /** 包装错误响应 */
  static error(
    code: number,
    message: string,
    path?: string,
  ): BaseResponseVo<null> {
    return {
      code,
      success: false,
      message,
      data: null,
      timestamp: Math.floor(Date.now() / 1000),
      path,
    };
  }
}
