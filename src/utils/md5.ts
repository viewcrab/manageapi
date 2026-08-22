import * as CryptoJS from 'crypto-js';

/**
 * 计算字符串的 MD5 哈希值（小写十六进制）
 * @param input 要哈希的字符串
 * @returns 32位小写MD5字符串
 */
export function md5(input: string): string {
  return CryptoJS.MD5(input).toString(CryptoJS.enc.Hex);
}

/**
 * 密码加盐前缀（用户要求：明文密码前拼接该前缀后再 MD5）
 * 存储值 = md5('viewcrabuser' + 明文密码)，防止彩虹表直接还原
 */
export const PWD_SALT = 'viewcrabuser';

/**
 * 密码加密：md5(PWD_SALT + 明文密码)
 * 用于注册/创建/修改用户时写入 user.pwd，以及登录时校验
 * @param plainPwd 明文密码（已由 RSA 解密后的密码）
 * @returns 32位小写MD5密文
 */
export function encryptPassword(plainPwd: string): string {
  return md5(`${PWD_SALT}${plainPwd}`);
}
