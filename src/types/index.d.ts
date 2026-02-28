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
