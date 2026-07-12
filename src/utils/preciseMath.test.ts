/**
 * 精确数学计算工具验证
 * 简单的验证脚本，用于测试精确加减法功能
 */
import { preciseAdd, preciseSubtract, preciseMultiply, preciseDivide } from './preciseMath';

console.log('开始测试精确数学计算工具...');

// 测试精确加法
console.log('\n=== 精确加法测试 ===');
console.log('0.1 + 0.2 =', preciseAdd(0.1, 0.2));
console.log('0.1 + 0.2 应该等于 0.3:', preciseAdd(0.1, 0.2) === 0.3);

console.log('1 + 2 =', preciseAdd(1, 2));
console.log('1 + 2 应该等于 3:', preciseAdd(1, 2) === 3);

console.log('0.1 + 0.22 =', preciseAdd(0.1, 0.22));
console.log('0.1 + 0.22 应该等于 0.32:', preciseAdd(0.1, 0.22) === 0.32);

// 测试精确减法
console.log('\n=== 精确减法测试 ===');
console.log('0.3 - 0.1 =', preciseSubtract(0.3, 0.1));
console.log('0.3 - 0.1 应该等于 0.2:', preciseSubtract(0.3, 0.1) === 0.2);

console.log('5 - 2 =', preciseSubtract(5, 2));
console.log('5 - 2 应该等于 3:', preciseSubtract(5, 2) === 3);

console.log('0.3 - 0.11 =', preciseSubtract(0.3, 0.11));
console.log('0.3 - 0.11 应该等于 0.19:', preciseSubtract(0.3, 0.11) === 0.19);

// 测试精确乘法
console.log('\n=== 精确乘法测试 ===');
console.log('0.2 * 0.3 =', preciseMultiply(0.2, 0.3));
console.log('0.2 * 0.3 应该等于 0.06:', preciseMultiply(0.2, 0.3) === 0.06);

console.log('2 * 3 =', preciseMultiply(2, 3));
console.log('2 * 3 应该等于 6:', preciseMultiply(2, 3) === 6);

console.log('0.1 * 0.1 =', preciseMultiply(0.1, 0.1));
console.log('0.1 * 0.1 应该等于 0.01:', preciseMultiply(0.1, 0.1) === 0.01);

// 测试精确除法
console.log('\n=== 精确除法测试 ===');
console.log('0.6 / 0.2 =', preciseDivide(0.6, 0.2));
console.log('0.6 / 0.2 应该等于 3:', preciseDivide(0.6, 0.2) === 3);

console.log('6 / 2 =', preciseDivide(6, 2));
console.log('6 / 2 应该等于 3:', preciseDivide(6, 2) === 3);

// 测试除零错误
console.log('\n=== 除零错误测试 ===');
try {
  preciseDivide(1, 0);
  console.log('除零错误测试失败：应该抛出异常');
} catch (error) {
  console.log('除零错误测试成功：正确抛出异常');
}

console.log('\n测试完成！');