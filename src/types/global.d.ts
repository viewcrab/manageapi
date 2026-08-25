import { Request } from 'express';

// 扩展 Express 的 Request 接口
declare global {
  namespace Express {
    interface User {
      id: string;
      userCode: string;
      mobile: string;
      // ... 其他你存入 user 的字段
    }

    interface Request {
      user?: User; // 注意：可能为 undefined（未登录时）
      requestId?: string; // RequestLoggerMiddleware 注入，用于全链路日志追踪
    }
  }
}

// 注意：本文件含 import，是模块文件；顶层 type 为模块级。
// 全局 ReqContext 统一在 src/types/index.d.ts 定义，此处不再重复声明。
