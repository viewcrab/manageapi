 **
 * 精确加减法功能验证
 */
import { preciseAdd, preciseSubtract } from './src/utils/preciseMath';

console.log('=== 精确加减法功能验证 ===');

// 验证传统浮点数计算的问题
console.log('传统计算 0.1 + 0.2 =', 0.1 + 0.2);
console.log('精确计算 0.1 + 0.2 =', preciseAdd(0.1, 0.2));

console.log('传统计算 0.3 - 0.1 =', 0.3 - 0.1);
console.log('精确计算 0.3 - 0.1 =', preciseSubtract(0.3, 0.1));

// 更多测试用例
console.log('\n=== 更多测试用例 ===');
console.log('0.1 + 0.22 =', preciseAdd(0.1, 0.22));
console.log('0.3 - 0.11 =', preciseSubtract(0.3, 0.11));

console.log('\n=== 功能验证完成 ===');