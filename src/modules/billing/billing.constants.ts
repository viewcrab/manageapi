/**
 * 账单分类最大层级：1 = 顶级，2 = 顶级 + 一层子分类。
 * 对应 App「记一笔」的九宫格（一级）+ 子分类胶囊行（二级）。
 */
export const BILLING_CATEGORY_MAX_DEPTH = 2;

/**
 * billing_category.owner_key 生成列在 user_id IS NULL 时使用的哨兵值。
 * MySQL 唯一索引把多个 NULL 视为互不相同，所以公共分类必须归一成同一个值才能唯一。
 * 仅在 SQL DDL 侧使用，应用层不写这个字段。
 */
export const BILLING_CATEGORY_SYSTEM_OWNER = '__SYSTEM__';

/**
 * 汇总分组白名单：把 BillingSummaryDto.type 从「任意字符串」收敛成受控的枚举键。
 *
 * 原实现直接把请求参数插进 `billing.${type}`，存在 SQL 注入面；改为查表取表达式。
 * `billingCategoryId` 需要 JOIN 分类表才能拿到名字。
 */
export const BILLING_SUMMARY_GROUPS = {
  platform: { expr: 'billing.platform', needsJoin: false },
  billingType: { expr: 'billing.billingType', needsJoin: false }, // 过渡期保留
  billingCategoryId: { expr: 'category.name', needsJoin: true },
} as const;

export type BillingSummaryGroup = keyof typeof BILLING_SUMMARY_GROUPS;

export const BILLING_SUMMARY_GROUP_KEYS = Object.keys(
  BILLING_SUMMARY_GROUPS,
) as BillingSummaryGroup[];
