import { normalizeText, parseBillText, type BillCategoryRef } from './bill-text-parser';

/**
 * 解析器是「拍照识别 / 语音记账」的质量闸门：
 * 它认错金额 → 用户记错账；它认错分类 → 用户要改两下。
 * 所以这里按**真实会遇到的文本**写用例（微信/支付宝截图、小票、口述），
 * 不用编造的规整串。
 */

/** 「现在」固定住：否则「昨天」这类相对日期会让断言随运行日期漂移 */
const NOW = new Date(2026, 8, 20, 21, 30, 0); // 2026-09-20 21:30

const CATEGORIES: BillCategoryRef[] = [
  { id: 'sys-food', name: '餐饮' },
  { id: 'sys-traffic', name: '交通' },
  { id: 'sys-shopping', name: '购物' },
  { id: 'my-pet', name: '宠物' },
];

/** 微信/支付宝付款截图的典型版面 */
const WECHAT_PAY = [
  '微信支付',
  '¥128.50',
  '付款成功',
  '收款方：永辉超市',
  '交易时间：2026-09-19 18:32:10',
].join('\n');

describe('parseBillText 金额', () => {
  it('微信付款截图：取 ¥ 金额、备注取收款方、时间取交易时间', () => {
    const r = parseBillText(WECHAT_PAY, CATEGORIES, NOW);

    expect(r.amount).toBe(128.5);
    expect(r.type).toBe('OUTPUT');
    expect(r.desc).toBe('永辉超市');
    // 2026-09-19，时分秒沿用「现在」
    expect(new Date(r.billingTime * 1000).getDate()).toBe(19);
    expect(new Date(r.billingTime * 1000).getMonth()).toBe(8);
  });

  it('小票上「实付」优先于「合计」（用了优惠券时合计不是实付）', () => {
    const text = '合计 128.50\n优惠 -8.50\n实付 120.00';
    expect(parseBillText(text, CATEGORIES, NOW).amount).toBe(120);
  });

  it('认千分位与全角数字', () => {
    expect(parseBillText('订单金额：1,280.00', CATEGORIES, NOW).amount).toBe(
      1280,
    );
    expect(parseBillText('金额：１２８．５０元', CATEGORIES, NOW).amount).toBe(
      128.5,
    );
  });

  it('把时间/日期/订单号排除在金额之外', () => {
    const text = '交易时间 12:30 日期 2026-09-20 订单号 2026092012345678';
    expect(parseBillText(text, CATEGORIES, NOW).amount).toBeUndefined();
  });

  it('没有带标记的数字时不猜金额', () => {
    const r = parseBillText('今天天气不错', CATEGORIES, NOW);
    expect(r.amount).toBeUndefined();
    expect(r.warnings).toContain('没识别出金额，请手动填写');
    expect(r.confidence).toBe('low');
  });
});

describe('parseBillText 语音口述', () => {
  it('中文数词 + 块：昨天买菜三十五块', () => {
    const r = parseBillText('昨天买菜三十五块', CATEGORIES, NOW);

    expect(r.amount).toBe(35);
    expect(r.type).toBe('OUTPUT');
    expect(new Date(r.billingTime * 1000).getDate()).toBe(19);
    expect(r.categoryName).toBe('餐饮');
    expect(r.confidence).toBe('high');
  });

  it('带毛的复合金额：三十五块五毛', () => {
    expect(parseBillText('买水果三十五块五毛', CATEGORIES, NOW).amount).toBe(
      35.5,
    );
  });

  it('中文数词只在钱语境里转换（「两个人」不动）', () => {
    expect(normalizeText('这里一共两个人')).toBe('这里一共两个人');
    expect(normalizeText('一共三十五元')).toBe('一共35元');
  });

  it('收入口述：收到工资八千', () => {
    const r = parseBillText('收到工资八千块', CATEGORIES, NOW);
    expect(r.amount).toBe(8000);
    expect(r.type).toBe('INPUT');
  });
});

describe('parseBillText 收支方向', () => {
  it('「收款方」不能把支出误判成收入', () => {
    // 微信付款截图里一定有「收款方」，裸词「收款」不能当收入信号
    expect(parseBillText(WECHAT_PAY, CATEGORIES, NOW).type).toBe('OUTPUT');
  });

  it('收款成功 / 退款 判为收入', () => {
    expect(
      parseBillText('收款成功 ¥200.00 收款方：张三', CATEGORIES, NOW).type,
    ).toBe('INPUT');
    expect(parseBillText('退款 ¥58.00 已到账', CATEGORIES, NOW).type).toBe(
      'INPUT',
    );
  });

  it('收入词与支出强信号同时出现时按支出', () => {
    expect(
      parseBillText('付款成功 退款说明 合计 30.00', CATEGORIES, NOW).type,
    ).toBe('OUTPUT');
  });
});

describe('parseBillText 日期', () => {
  it('相对日期：今天 / 昨天 / 前天', () => {
    const day = (text: string) =>
      new Date(parseBillText(text, CATEGORIES, NOW).billingTime * 1000).getDate();
    expect(day('今天买菜 30元')).toBe(20);
    expect(day('昨天买菜 30元')).toBe(19);
    expect(day('前天买菜 30元')).toBe(18);
  });

  it('短日期补当年：9月20日', () => {
    const d = new Date(
      parseBillText('9月20日 支出 35.00 合计 35.00', CATEGORIES, NOW)
        .billingTime * 1000,
    );
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(8);
    expect(d.getDate()).toBe(20);
  });

  it('日期标签附近优先（避开小票上的打印时间干扰）', () => {
    const text = '打印时间 2026-01-01\n消费时间 2026-09-19\n合计 20.00';
    const d = new Date(parseBillText(text, CATEGORIES, NOW).billingTime * 1000);
    expect(d.getMonth()).toBe(8);
    expect(d.getDate()).toBe(19);
  });

  it('乱日期不崩，退回今天', () => {
    const r = parseBillText('2026-13-45 买菜 30元', CATEGORIES, NOW);
    expect(new Date(r.billingTime * 1000).getDate()).toBe(20);
  });
});

describe('parseBillText 分类', () => {
  it('关键词命中用户分类表', () => {
    expect(parseBillText('滴滴打车 28.00元', CATEGORIES, NOW).categoryName).toBe(
      '交通',
    );
    expect(parseBillText('永辉超市 ¥88.00', CATEGORIES, NOW).categoryName).toBe(
      '购物',
    );
  });

  it('自定义分类靠「分类名出现在文本里」兜底', () => {
    expect(
      parseBillText('宠物医院 挂号 260元', CATEGORIES, NOW).categoryName,
    ).toBe('宠物');
  });

  it('关键词命中但用户没有对应分类 → 不猜，留空并提示', () => {
    const only = [{ id: 'sys-food', name: '餐饮' }];
    const r = parseBillText('滴滴打车 28.00元', only, NOW);

    expect(r.categoryId).toBeNull();
    expect(r.categoryName).toBeNull();
    expect(r.warnings).toContain('没能匹配到分类，请自行选择');
    expect(r.confidence).toBe('low');
  });

  it('没有分类表时不崩', () => {
    const r = parseBillText('买菜 30元', [], NOW);
    expect(r.categoryId).toBeNull();
  });
});

describe('parseBillText 其他', () => {
  it('备注标签取到值为止，值在下一行也能取到', () => {
    expect(
      parseBillText('商户名称\n永辉超市\n合计 88.00', CATEGORIES, NOW).desc,
    ).toBe('永辉超市');
  });

  it('空文本不抛异常', () => {
    const r = parseBillText('', CATEGORIES, NOW);
    expect(r.amount).toBeUndefined();
    expect(r.billingTime).toBe(Math.floor(NOW.getTime() / 1000));
    expect(r.warnings).toHaveLength(2);
  });

  it('不改写调用方传进来的原文（解析在副本上做）', () => {
    const raw = '买菜三十五块';
    parseBillText(raw, CATEGORIES, NOW);
    expect(raw).toBe('买菜三十五块');
  });
});
