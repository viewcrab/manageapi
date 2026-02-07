import { Request } from 'express';

// 扩展 Express 的 Request 接口
declare global {
  namespace Express {
    interface User {
      userId: string;
      userCode: string;
      mobile: string;
      // ... 其他你存入 user 的字段
    }

    interface Request {
      user?: User; // 注意：可能为 undefined（未登录时）
    }
  }
}

// 请求上下文类型
type ReqContext = Request & {
  user: {
    userId: string;
    userCode: string;
    mobile: string;
  };
};
