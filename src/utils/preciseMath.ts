/**
 * 精确的加减法计算工具
 * 用于处理浮点数精度问题，提供准确的数学运算
 */

/**
 * 将数字转换为字符串，避免浮点数精度问题
 * @param num 要转换的数字
 * @returns 数字的字符串表示
 */
function toSafeString(num: number): string {
  return num.toString();
}

/**
 * 获取数字的小数位数
 * @param num 要分析的数字
 * @returns 小数位数
 */
function getDecimalPlaces(num: number): number {
  const str = toSafeString(num);
  const index = str.indexOf('.');
  return index === -1 ? 0 : str.length - index - 1;
}

/**
 * 将数字转换为整数（乘以适当的10的幂次）
 * @param num 要转换的数字
 * @param decimalPlaces 小数位数
 * @returns 转换后的整数
 */
function toInteger(num: number, decimalPlaces: number): number {
  return Math.round(num * Math.pow(10, decimalPlaces));
}

/**
 * 获取两个数字的小数位数的最大值
 * @param a 第一个数字
 * @param b 第二个数字
 * @returns 最大小数位数
 */
function getMaxDecimalPlaces(a: number, b: number): number {
  return Math.max(getDecimalPlaces(a), getDecimalPlaces(b));
}

/**
 * 精确加法
 * @param a 第一个加数
 * @param b 第二个加数
 * @returns 两数之和
 */
export function preciseAdd(a: number, b: number): number {
  const maxDecimalPlaces = getMaxDecimalPlaces(a, b);
  const aInteger = toInteger(a, maxDecimalPlaces);
  const bInteger = toInteger(b, maxDecimalPlaces);
  const sum = aInteger + bInteger;
  return sum / Math.pow(10, maxDecimalPlaces);
}

/**
 * 精确减法
 * @param a 被减数
 * @param b 减数
 * @returns 两数之差
 */
export function preciseSubtract(a: number, b: number): number {
  const maxDecimalPlaces = getMaxDecimalPlaces(a, b);
  const aInteger = toInteger(a, maxDecimalPlaces);
  const bInteger = toInteger(b, maxDecimalPlaces);
  const difference = aInteger - bInteger;
  return difference / Math.pow(10, maxDecimalPlaces);
}

/**
 * 精确乘法
 * @param a 第一个乘数
 * @param b 第二个乘数
 * @returns 两数之积
 */
export function preciseMultiply(a: number, b: number): number {
  const aDecimalPlaces = getDecimalPlaces(a);
  const bDecimalPlaces = getDecimalPlaces(b);
  const totalDecimalPlaces = aDecimalPlaces + bDecimalPlaces;
  const aInteger = toInteger(a, aDecimalPlaces);
  const bInteger = toInteger(b, bDecimalPlaces);
  const product = aInteger * bInteger;
  return product / Math.pow(10, totalDecimalPlaces);
}

/**
 * 精确除法
 * @param a 被除数
 * @param b 除数
 * @param precision 保留小数位数，默认为10
 * @returns 两数之商
 */
export function preciseDivide(
  a: number,
  b: number,
  precision: number = 10,
): number {
  if (b === 0) {
    throw new Error('除数不能为零');
  }
  const aDecimalPlaces = getDecimalPlaces(a);
  const bDecimalPlaces = getDecimalPlaces(b);
  const aInteger = toInteger(a, aDecimalPlaces);
  const bInteger = toInteger(b, bDecimalPlaces);
  const quotient = aInteger / bInteger;
  return Number(quotient.toFixed(precision));
}

/**
 * 格式化数字，去除尾随零
 * @param num 要格式化的数字
 * @returns 格式化后的数字字符串
 */
export function formatNumber(num: number): string {
  return num.toString().replace(/\.?0+$/, '');
}
