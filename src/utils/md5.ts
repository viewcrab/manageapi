import * as CryptoJS from 'crypto-js';

/**
 * 计算字符串的 MD5 哈希值（小写十六进制）
 * @param input 要哈希的字符串
 * @returns 32位小写MD5字符串
 */
export function md5(input: string): string {
  return CryptoJS.MD5(input).toString(CryptoJS.enc.Hex);
}
