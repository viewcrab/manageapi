/**
 * 精确数学计算工具测试
 */
import { preciseAdd, preciseSubtract, preciseMultiply, preciseDivide } from './preciseMath';

describe('精确数学计算工具测试', () => {
  describe('精确加法测试', () => {
    it('应该正确处理简单加法', () => {
      expect(preciseAdd(0.1, 0.2)).toBeCloseTo(0.3);
    });

    it('应该正确处理整数加法', () => {
      expect(preciseAdd(1, 2)).toBe(3);
    });

    it('应该正确处理负数加法', () => {
      expect(preciseAdd(-1, 2)).toBe(1);
    });

    it('应该正确处理小数位数不同的加法', () => {
      expect(preciseAdd(0.1, 0.22)).toBeCloseTo(0.32);
    });
  });

  describe('精确减法测试', () => {
    it('应该正确处理简单减法', () => {
      expect(preciseSubtract(0.3, 0.1)).toBeCloseTo(0.2);
    });

    it('应该正确处理整数减法', () => {
      expect(preciseSubtract(5, 2)).toBe(3);
    });

    it('应该正确处理负数减法', () => {
      expect(preciseSubtract(-1, 2)).toBe(-3);
    });

    it('应该正确处理小数位数不同的减法', () => {
      expect(preciseSubtract(0.3, 0.11)).toBeCloseTo(0.19);
    });
  });

  describe('精确乘法测试', () => {
    it('应该正确处理简单乘法', () => {
      expect(preciseMultiply(0.2, 0.3)).toBeCloseTo(0.06);
    });

    it('应该正确处理整数乘法', () => {
      expect(preciseMultiply(2, 3)).toBe(6);
    });

    it('应该正确处理小数乘法', () => {
      expect(preciseMultiply(0.1, 0.1)).toBeCloseTo(0.01);
    });
  });

  describe('精确除法测试', () => {
    it('应该正确处理简单除法', () => {
      expect(preciseDivide(0.6, 0.2)).toBe(3);
    });

    it('应该正确处理整数除法', () => {
      expect(preciseDivide(6, 2)).toBe(3);
    });

    it('应该正确处理除零错误', () => {
      expect(() => preciseDivide(1, 0)).toThrow('除数不能为零');
    });
  });
});