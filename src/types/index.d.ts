/**
 * @deprecated 旧版响应信封类型（{ code, data, msg }），已废弃。
 * 统一响应格式请使用 @app/common/vo/base.vo 的 BaseResponseVo：
 * 成功 { code:200, success:true, message, data, timestamp }
 * 错误 { code, success:false, message, data:null, timestamp, path }
 */
type ApiResult<T> = {
  code: number;
  data: T;
  msg: string;
  timestamp: number;
};

type TokenData = {
  mobile: string;
  userCode: string;
  tokenType: string;
  id: string;
};
type ReqContext = {
  user: TokenData;
};

type terminalType = 'WEB' | 'APP' | 'MINI_PROGRAM';
