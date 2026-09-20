/**
 * 识别文本 → 账单字段（纯函数，图片 OCR 与语音转写共用）。
 *
 * 输入是「一段文字」：可能是小票/支付截图的整页 OCR 文本，也可能是
 * 「昨天买菜三十五」这样的语音转写。输出直接对应「记一笔」表单的字段，
 * 前端拿去做预填，用户核对后自己点保存 —— 所以这里**宁可少填也不要填错**：
 * 拿不准的字段留空并给 warnings，绝不猜一个看起来合理的值。
 *
 * 三条硬规矩：
 *  1. 只认阿拉伯数字与「三十五块」这类中文数词，不猜没有金额的文本；
 *  2. 分类必须能在**用户自己的分类表**里找到对应名字才返回，否则留空；
 *  3. 所有解析都在归一化后的副本上做，rawText 原样返回（前端要展示给用户看）。
 */
import {
  AMOUNT_LABELS,
  CATEGORY_KEYWORDS,
  DATE_LABELS,
  INCOME_WORDS,
  MERCHANT_LABELS,
  OUTPUT_WORDS,
} from './bill-keywords';

/** 用户可用分类（系统公共 ∪ 本人私有），由调用方从仓储取好传进来 */
export interface BillCategoryRef {
  id: string;
  name: string;
}

export interface ParsedBill {
  /** 没识别出金额时为 undefined（前端提示手填） */
  amount?: number;
  type: 'INPUT' | 'OUTPUT';
  /** 秒级时间戳 */
  billingTime: number;
  categoryId: string | null;
  categoryName: string | null;
  desc: string;
  /** high = 金额与分类都比较确定；low = 有字段落空，前端提示用户重点核对 */
  confidence: 'high' | 'low';
  warnings: string[];
}

/** 金额候选：priority 越小越可信（0=带标签，1=块毛分，2=¥，3=元/块，4=裸小数兜底） */
interface AmountCandidate {
  value: number;
  priority: number;
}

/** 中文数词（含「两」和「〇」） */
const CN_NUM_CHARS = '零〇一二两三四五六七八九十百千万亿点';
const CN_RUN_RE = new RegExp(`[${CN_NUM_CHARS}]+`, 'g');
/** 数词后紧跟的钱单位（决定「三十五」要不要转成 35） */
const CN_MONEY_AFTER_RE = /^\s*(?:元|块|毛|角|分|钱|人民币|¥|￥)/;
/** 数词前是花钱动作（覆盖「买菜三十五」这种不带单位的说法） */
const CN_MONEY_BEFORE_RE = /[花付收买充赚领交借支销赏]$/;

/**
 * 金额扫描。
 * 前后瞻把「12:30」「2026-09-20」「订单号 2026092012345678」这类数字排除掉：
 * 起始位置前面不能是数字/小数点/连字符/斜杠，结束位置后面也不能是同类字符。
 * （『:』不放进后瞻之外的原因见下方注释——标签后面常直接跟冒号。）
 */
const MONEY_RE =
  /(?<![\d.,\-/])([¥￥]?\s*)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?:\s*(元|块))?(?![\d.,\-/:])/g;

/** 中文数词 → 数字；不合法（如「十八十」）返回 null，由调用方保留原文 */
function parseCnNumber(run: string): number | null {
  if (run.includes('点')) {
    const [intPart, decPart] = run.split('点');
    const intVal = intPart ? parseCnNumber(intPart) : 0;
    if (intVal === null) return null;
    const digits = [...(decPart ?? '')]
      .map((c) => '零〇一二三四五六七八九'.indexOf(c))
      .filter((n) => n >= 0);
    if (digits.length === 0) return intVal;
    return intVal + Number(`0.${digits.join('')}`);
  }

  const DIGITS: Record<string, number> = {
    零: 0,
    〇: 0,
    一: 1,
    两: 2,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
  };
  const UNITS: Record<string, number> = {
    十: 10,
    百: 100,
    千: 1000,
    万: 10000,
    亿: 100000000,
  };

  let total = 0;
  let section = 0;
  let current = 0;
  let sawAny = false;

  for (const ch of run) {
    if (ch in DIGITS) {
      current = DIGITS[ch];
      sawAny = true;
      continue;
    }
    const unit = UNITS[ch];
    if (!unit) return null;
    sawAny = true;
    if (unit >= 10000) {
      section = (section + current) * unit;
      total += section;
      section = 0;
    } else {
      // 「十五」= 15（十前面没有数字时按 1 算）
      section += (current === 0 ? 1 : current) * unit;
    }
    current = 0;
  }
  if (!sawAny) return null;
  return total + section + current;
}

/**
 * 文本归一化（在副本上做，rawText 仍返回原文）：
 *  - 全角数字/小数点/￥ → 半角（OCR 经常吐全角）
 *  - 「三十五块」这类中文数词 → 阿拉伯数字，但**只在钱语境里**转：
 *    后面跟钱单位，或前面是花钱动作。否则「一共两个人」会被改成「1共2个人」。
 */
export function normalizeText(text: string): string {
  let out = text
    // fromCharCode 不能省：String(0xff11 - 0xfee0) 是 "49"（十进制码位），
    // 不是字符 '1' ——「１２８」会变成「495056」
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/[￥]/g, '¥')
    .replace(/：/g, ':');

  // 先存一份原文再替换：回调里的 offset 是相对**替换前**的字符串算的，
  // 直接引用 out 会拿到正在被改写的那一份（赋值在 replace 之后才发生，容易看错）。
  const src = out;
  out = src.replace(CN_RUN_RE, (run, offset: number) => {
    const before = src.slice(Math.max(0, offset - 4), offset);
    const after = src.slice(offset + run.length);
    const inMoneyContext =
      CN_MONEY_AFTER_RE.test(after) || CN_MONEY_BEFORE_RE.test(before);
    if (!inMoneyContext) return run;
    const value = parseCnNumber(run);
    return value === null ? run : String(value);
  });

  return out;
}

/** 把一个金额串（可能带千分位）转成数字 */
function toAmount(intPart: string, decPart?: string): number {
  const int = Number(intPart.replace(/,/g, ''));
  if (!Number.isFinite(int)) return NaN;
  const dec = decPart ? Number(`0.${decPart}`) : 0;
  return Math.round((int + dec) * 100) / 100;
}

/** 千分位与小数：整数部分 1~3 位 + 逗号分组，或纯数字；排除超长数字串（订单号） */
function isPlausibleAmount(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value < 1000000;
}

/**
 * 扫描所有金额候选。
 * priority: 0 带标签 / 1 「X块Y毛」/ 2 带 ¥ / 3 带元块 / 4 裸小数
 */
function scanAmounts(text: string): AmountCandidate[] {
  const candidates: AmountCandidate[] = [];

  // 0) 带标签：按 AMOUNT_LABELS 的顺序（顺序即优先级，见 bill-keywords）
  for (const label of AMOUNT_LABELS) {
    const idx = text.indexOf(label);
    if (idx < 0) continue;
    const window = text.slice(idx + label.length, idx + label.length + 20);
    MONEY_RE.lastIndex = 0;
    const m = MONEY_RE.exec(window);
    if (!m) continue;
    const value = toAmount(m[2], m[3]);
    if (isPlausibleAmount(value)) candidates.push({ value, priority: 0 });
    break; // 顺序即优先级：命中一个标签就不再往后找
  }

  // 1) 「35块5毛」「35块5」——复合金额，低位毛/角/分要并进小数
  // 前置 lookbehind 挡掉「0.5块」里的「5块」：那是一个小数，不是「5块」
  const composite = /(?<![\d.])(\d+)\s*块\s*(\d+)?\s*(?:毛|角)?\s*(\d+)?\s*分?/.exec(
    text,
  );
  if (composite) {
    const yuan = Number(composite[1]);
    const jiao = composite[2] ? Number(composite[2]) : 0;
    const fen = composite[3] ? Number(composite[3]) : 0;
    const value = Math.round((yuan + jiao / 10 + fen / 100) * 100) / 100;
    if (isPlausibleAmount(value)) candidates.push({ value, priority: 1 });
  }

  // 2) 带 ¥ 前缀 / 3) 带元、块后缀 / 4) 裸小数兜底
  MONEY_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MONEY_RE.exec(text)) !== null) {
    const value = toAmount(m[2], m[3]);
    if (!isPlausibleAmount(value)) continue;
    const hasSymbol = (m[1] ?? '').includes('¥');
    const hasUnit = Boolean(m[4]);
    if (hasSymbol) candidates.push({ value, priority: 2 });
    else if (hasUnit) candidates.push({ value, priority: 3 });
    else if (m[3]) candidates.push({ value, priority: 4 }); // 只认带小数的裸数
  }

  return candidates;
}

/** 挑金额：先按优先级，同优先级取最大的那个（小票上「合计」常比单笔大） */
function pickAmount(candidates: AmountCandidate[]): number | undefined {
  if (candidates.length === 0) return undefined;
  const best = Math.min(...candidates.map((c) => c.priority));
  const group = candidates.filter((c) => c.priority === best);
  return Math.max(...group.map((c) => c.value));
}

/** 从标签后取一段文本（值可能在下一行，跳过空行） */
function pickLabeledText(text: string, labels: string[], maxLen: number): string {
  for (const label of labels) {
    const idx = text.indexOf(label);
    if (idx < 0) continue;
    const rest = text.slice(idx + label.length);
    const lines = rest
      .split(/[\n\r]/)
      .map((line) => line.replace(/^[\s:：]*/, '').trim())
      .filter((line) => line.length > 0);
    const value = lines[0];
    if (!value) continue;
    // 值行本身只是另一个标签（如「商户」下面又写「交易时间」）→ 放弃，别把噪音当备注
    if (/^[一-龥]{2,6}$/.test(value) && DATE_LABELS.includes(value)) {
      continue;
    }
    return value.slice(0, maxLen);
  }
  return '';
}

/** 日期：先看日期标签附近，再全文找绝对日期，最后退回今天 */
function pickBillingTime(text: string, now: Date): number {
  const build = (y: number, m: number, d: number): number | null => {
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const date = new Date(
      y,
      m - 1,
      d,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
    );
    // 跨月进位（如 2 月 30 日）会被 Date 归一化成别的日期，这里回读校验
    if (date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return Math.floor(date.getTime() / 1000);
  };

  /** 相对词：今天/昨天/前天/大前天 */
  const rel = (offset: number): number => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return Math.floor(d.getTime() / 1000);
  };

  /** 在给定片段里找绝对日期 */
  const findAbsolute = (segment: string): number | null => {
    const full = /(\d{4})\s*[-\/年]\s*(\d{1,2})\s*[-\/月]\s*(\d{1,2})\s*日?/.exec(
      segment,
    );
    if (full) {
      const ts = build(Number(full[1]), Number(full[2]), Number(full[3]));
      if (ts !== null) return ts;
    }
    const short = /(\d{1,2})\s*[-\/月]\s*(\d{1,2})\s*日/.exec(segment);
    if (short) {
      const ts = build(
        now.getFullYear(),
        Number(short[1]),
        Number(short[2]),
      );
      if (ts !== null) return ts;
    }
    return null;
  };

  // 1) 日期标签附近更可信（小票上常有打印时间/活动日期干扰）
  for (const label of DATE_LABELS) {
    const idx = text.indexOf(label);
    if (idx < 0) continue;
    const segment = text.slice(idx + label.length, idx + label.length + 24);
    const ts = findAbsolute(segment);
    if (ts !== null) return ts;
  }

  // 2) 相对日期词
  const relativeWords: Array<[string[], number]> = [
    [['大前天'], -3],
    [['前天'], -2],
    [['昨天', '昨日'], -1],
    [['今天', '今日'], 0],
  ];
  for (const [words, offset] of relativeWords) {
    if (words.some((w) => text.includes(w))) return rel(offset);
  }

  // 3) 全文绝对日期
  const ts = findAbsolute(text);
  if (ts !== null) return ts;

  // 4) 兜底：今天（保留当前时分秒）
  return Math.floor(now.getTime() / 1000);
}

/** 收支：先看强支出词，再看收入词，都没有则按支出（记账 App 的多数场景） */
function pickType(text: string): 'INPUT' | 'OUTPUT' {
  const hasOutput = OUTPUT_WORDS.some((w) => text.includes(w));
  const hasIncome = INCOME_WORDS.some((w) => text.includes(w));
  if (hasIncome && !hasOutput) return 'INPUT';
  return 'OUTPUT';
}

/** 按分类名候选挑一个分类：精确同名优先，其次唯一包含匹配，歧义则放弃 */
function pickCategoryByName(
  categories: BillCategoryRef[],
  names: string[],
): BillCategoryRef | null {
  const exact = categories.find((c) => names.includes(c.name));
  if (exact) return exact;
  const partial = categories.filter((c) =>
    names.some((n) => c.name.includes(n) || n.includes(c.name)),
  );
  return partial.length === 1 ? partial[0] : null;
}

/**
 * 分类：先用关键词表打语义标签，再在用户分类表里找同名分类；
 * 关键词没命中时退一步 —— 分类名本身出现在文本里（用户自定义分类靠这条）。
 * 永远不返回「最接近」的猜测：找不到就 null，让用户自己点一下。
 */
function pickCategory(
  text: string,
  categories: BillCategoryRef[],
): BillCategoryRef | null {
  for (const group of CATEGORY_KEYWORDS) {
    if (!group.words.some((w) => text.includes(w))) continue;
    const hit = pickCategoryByName(categories, group.names);
    if (hit) return hit;
    // 关键词命中了但用户没有对应分类 → 继续试下一组（别的词可能对得上）
  }

  // 兜底：文本里直接出现了分类名（取最长的那个，避免「餐」压过「餐饮」）
  const mentioned = categories
    .filter((c) => c.name.length >= 2 && text.includes(c.name))
    .sort((a, b) => b.name.length - a.name.length);
  return mentioned[0] ?? null;
}

/**
 * 解析入口。
 * @param text 原始识别文本（OCR 整页 / 语音转写）
 * @param categories 用户可用分类（系统 ∪ 私有）
 * @param now 便于测试注入的「现在」
 */
export function parseBillText(
  text: string,
  categories: BillCategoryRef[] = [],
  now: Date = new Date(),
): ParsedBill {
  const warnings: string[] = [];
  const normalized = normalizeText(text ?? '');
  const content = normalized.trim();

  const amount = pickAmount(scanAmounts(content));
  if (amount === undefined) {
    warnings.push('没识别出金额，请手动填写');
  }

  const category = pickCategory(content, categories);
  if (!category) {
    warnings.push('没能匹配到分类，请自行选择');
  }

  const desc = pickLabeledText(content, MERCHANT_LABELS, 50);
  const type = pickType(content);

  return {
    amount,
    type,
    billingTime: pickBillingTime(content, now),
    categoryId: category?.id ?? null,
    categoryName: category?.name ?? null,
    desc,
    confidence: amount !== undefined && category ? 'high' : 'low',
    warnings,
  };
}
