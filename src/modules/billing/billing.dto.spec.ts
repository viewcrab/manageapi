// modules/billing/billing.dto.spec.ts
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { CreateBillingDto, UpdateBillingDto } from './billing.dto';

/**
 * 走真实管道（与 billing.controller 上的 @UsePipes 同配置），能一并覆盖
 * `whitelist: true` 剥字段与 class-transformer 的 @Transform 时序。
 */
const pipe = new ValidationPipe({ transform: true, whitelist: true });

const transform = <T>(metatype: new () => T, value: unknown): Promise<T> =>
  pipe.transform(value, { type: 'body', metatype });

/** 跑管道并返回校验错误信息数组（无错误时返回空数组） */
async function errorsOf(
  metatype: new () => unknown,
  value: unknown,
): Promise<string[]> {
  try {
    await transform(metatype, value);
    return [];
  } catch (e) {
    const message = (e as BadRequestException).getResponse();
    const body = message as { message?: string | string[] };
    const list = body.message;
    return Array.isArray(list) ? list : [String(list)];
  }
}

describe('BillingDto', () => {
  describe('billingCategoryId 空串归一', () => {
    /**
     * 回归：空串曾原样落库。
     * service 里两处都是 `if (dto.billingCategoryId)`，空串是 falsy 所以绕过可见性校验，
     * 随后 `...dto` 把 '' 写进 billing_category_id —— 于是「无分类」在库里有了 NULL 和 ''
     * 两种写法（实测库里就抓到过 '' 的行），而 JOIN billing_category 永远匹配不上 ''。
     */
    it('空串 / 纯空白归一成 null', async () => {
      const dto = await transform(CreateBillingDto, {
        value: 1,
        type: 'output',
        billingTime: 1,
        billingCategoryId: '   ',
      });
      expect(dto.billingCategoryId).toBeNull();
    });

    it('不传时保持 undefined（不是 null）', async () => {
      const dto = await transform(CreateBillingDto, {
        value: 1,
        type: 'output',
        billingTime: 1,
      });
      expect(dto.billingCategoryId).toBeUndefined();
    });

    it('真 id 原样保留', async () => {
      const dto = await transform(CreateBillingDto, {
        value: 1,
        type: 'output',
        billingTime: 1,
        billingCategoryId: 'bcX1y2Z3aB4cD5e6',
      });
      expect(dto.billingCategoryId).toBe('bcX1y2Z3aB4cD5e6');
    });
  });

  describe('value 数字校验（@Validate 必须真的生效）', () => {
    const withValue = (value: unknown) =>
      errorsOf(CreateBillingDto, { value, type: 'output', billingTime: 1 });

    /**
     * 回归：IsNumberOrNumericString 少了 `@ValidatorConstraint()`，而 class-validator
     * 是按「已注册约束类」查表执行 `@Validate` 的 —— 表里没有它，校验函数一次都不跑，
     * 且不报任何错。于是 `value: 'abc'` 被 @Transform 转成 NaN 直接落库。
     */
    it('非数字字符串被拒（不再静默变成 NaN）', async () => {
      expect((await withValue('abc')).length).toBeGreaterThan(0);
    });

    it('对象被拒', async () => {
      expect((await withValue({ a: 1 })).length).toBeGreaterThan(0);
    });

    it('数字字符串照常放行并转成 number', async () => {
      const dto = await transform(CreateBillingDto, {
        value: '12.5',
        type: 'output',
        billingTime: 1,
      });
      expect(dto.value).toBe(12.5);
    });

    it('0 是合法金额（不能因为 falsy 被当成空）', async () => {
      expect(await withValue(0)).toEqual([]);
    });
  });

  describe('UpdateBillingDto 必须支持部分更新', () => {
    /**
     * 回归：UpdateBillingDto 曾 `extends CreateBillingDto`，于是 value / type /
     * billingTime 全都成了必填，`PUT /api/billings/update` 退化成「整体替换」——
     * 实测只发 `{id, billingCategoryId}` 会被
     * 「账单金额不能为空 / type must be a string / billingTime must be a number」拒掉，
     * 与 controller 注释里声明的「未传的字段保留原值」矛盾。
     */
    it('只传 id + 一个字段即可通过（不再要求回传 value/type/billingTime）', async () => {
      const errors = await errorsOf(UpdateBillingDto, {
        id: 'b1',
        billingCategoryId: '',
      });
      expect(errors).toEqual([]);
    });

    it('只传 id 也能通过（等同于不改任何字段）', async () => {
      const errors = await errorsOf(UpdateBillingDto, { id: 'b1' });
      expect(errors).toEqual([]);
    });

    it('id 仍然必填', async () => {
      const errors = await errorsOf(UpdateBillingDto, { value: 1 });
      expect(errors.some((m) => m.includes('账单ID'))).toBe(true);
    });

    it('传了的字段仍然照常校验（value 非法要报错）', async () => {
      const errors = await errorsOf(UpdateBillingDto, {
        id: 'b1',
        value: 'abc',
      });
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
