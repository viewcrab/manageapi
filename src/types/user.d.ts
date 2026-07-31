type UserItem = {
  id: stromg;
  userCode: string;
  pwd: string;
  mobile: string;
  nickName: string | null;
};

type UserInfo = {
  id: string;
  name: string; // 用户姓名
  nickname: string; //呢称
  phone: string; // 用户手机号
  userId: string; // 身份证
  avatar: string; // 头像
  mobile: string; // 用户手机号
  userCode: string; // 用户编码
};

type UserLoginToken = {
  id?: string;
  refershToken?: string;
  token: string;
  userCode: string;
  mobile: string;
  nickName: string | null;
  name?: string;
  avatar?: string;
};

type UserRegisterParams = { userCode: string; mobile: string; pwd: string };

type AnyObject = {
  [x: string]: any;
};
