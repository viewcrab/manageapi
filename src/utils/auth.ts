// src/utils/auth.ts

// 模拟从 localStorage 获取 token
export const getToken = (): string | null => {
  return localStorage.getItem('itv-access-token');
};

export const setToken = (token: string): void => {
  localStorage.setItem('itv-access-token', token);
};

export const removeToken = (): void => {
  localStorage.removeItem('itv-access-token');
};

// 判断是否已登录
export const isAuthenticated = (): boolean => {
  const token = getToken();
  if (!token) return false;
  return true;
  //   // 可选：校验 token 是否过期（需解码 JWT）
  //   try {
  //     const payload = JSON.parse(atob(token.split('.')[1]));
  //     return payload.exp * 1000 > Date.now();
  //   } catch (e) {
  //     return false;
  //   }
};
