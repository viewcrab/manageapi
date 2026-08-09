/**
 * 账单统计工具（queryBillingStats）
 * 自洽封装：意图识别 → prompt 注入 → 工具定义 → 执行 → 生成 echarts option
 *
 * 所有账单统计相关的逻辑集中在此处，不再散落在 ai.service.ts 里。
 * 加新工具只需模仿此文件，实现 AiTool 接口即可。
 */
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { z } from 'zod';
import { tool, DynamicStructuredTool } from '@langchain/core/tools';
import { QuickCodeService } from '@app/modules/quickCode/quickCode.service';
import { Billing } from '@app/modules/billing/billing.entity';
import type { AiTool, ChatMessage } from './ai-tool.interface';

type Dimension = 'platform' | 'billingType' | 'month' | 'day' | 'type';
type InOutType = 'INPUT' | 'OUTPUT';
type ChartType = 'bar' | 'line' | 'pie';

interface StatItem {
  key: string;
  label: string;
  value: number;
}

const BILLING_STATS_SCHEMA = z.object({
  dimension: z
    .enum(['platform', 'billingType', 'month', 'day', 'type'])
    .describe(
      "统计维度：'platform'=按平台，'billingType'=按账单分类，'month'=按月份分组，'day'=按指定月内的每一天(1号~31号)分组（必须同时传 year 和 month；若不传则默认当前年/当前月），'type'=按收支类型（收入/支出）分组",
    ),
  chartType: z
    .enum(['bar', 'line', 'pie'])
    .optional()
    .describe(
      "图表类型：'bar'=柱状图(默认)，'line'=折线图，'pie'=饼图。用户指定时按指定类型生成，未指定则用 bar。按日维度(day)默认 bar，用户说趋势/走势时用 line。",
    ),
  year: z.number().int().optional().describe('筛选年份，如 2024。不传则不按年筛选（当 dimension=day 时不传默认=当前真实年份）'),
  month: z
    .number()
    .int()
    .min(1)
    .max(12)
    .optional()
    .describe(
      '筛选月份(1-12)，需配合 year 使用，如 year=2024&month=3 表示 2024年3月。当 dimension=day 时不传则默认=当前真实月份',
    ),
  type: z
    .enum(['INPUT', 'OUTPUT'])
    .optional()
    .describe(
      "按收支类型筛选：'INPUT'=只统计收入，'OUTPUT'=只统计支出。不传则同时统计收入和支出。",
    ),
  dateRange: z
    .enum(['today', 'thisWeek', 'thisMonth', 'thisYear'])
    .optional()
    .describe(
      "相对时间范围（优先于 year/month）：'today'=今天/今日，'thisWeek'=本周/这周(周一到周日)，'thisMonth'=本月/这个月，'thisYear'=今年/本年。传此参数时工具自动计算时间范围，不需再传 year/month。",
    ),
  color: z
    .string()
    .optional()
    .describe(
      '整体图表颜色，支持中文（"红色""蓝色"）、英文（"red""blue"）、十六进制（"#ff0000"）。用户指定单一颜色时用此参数。',
    ),
  colors: z
    .record(z.string(), z.string())
    .optional()
    .describe(
      '每个分类/平台的颜色映射，key=分类名(label)，value=颜色。用户指定每个分类不同颜色时用此参数，如 {"医疗":"红色","教育":"蓝色"}。',
    ),
  colorRules: z
    .array(
      z.object({
        gt: z
          .number()
          .optional()
          .describe('大于此值时应用该颜色'),
        lte: z
          .number()
          .optional()
          .describe('小于等于此值时应用该颜色（可选，不传则只检查 gt）'),
        color: z
          .string()
          .describe('满足条件时应用的颜色，如"红色"、"blue"、"#ff0000"'),
      }),
    )
    .optional()
    .describe(
      '按数值大小着色规则（仅柱状图/折线图）。如"超过100红色，超过50黄色" → [{gt:100,color:"红色"},{gt:50,color:"黄色"}]。工具自动按 gt 从大到小排序匹配，不匹配任何规则的柱子用默认蓝色。',
    ),
});

export type BillingStatsArgs = z.infer<typeof BILLING_STATS_SCHEMA>;

/** 颜色名称→十六进制映射（支持中文/英文，echarts 默认色板风格） */
const COLOR_NAME_MAP: Record<string, string> = {
  '红': '#ee6666', '红色': '#ee6666', 'red': '#ee6666',
  '蓝': '#5470c6', '蓝色': '#5470c6', 'blue': '#5470c6',
  '绿': '#91cc75', '绿色': '#91cc75', 'green': '#91cc75',
  '黄': '#fac858', '黄色': '#fac858', 'yellow': '#fac858',
  '紫': '#9a60b4', '紫色': '#9a60b4', 'purple': '#9a60b4',
  '橙': '#fc8452', '橙色': '#fc8452', 'orange': '#fc8452',
  '青': '#3ba272', '青色': '#3ba272', 'cyan': '#3ba272',
  '粉': '#ee8888', '粉色': '#ee8888', 'pink': '#ee8888',
  '灰': '#aaaaaa', '灰色': '#aaaaaa', 'gray': '#aaaaaa', 'grey': '#aaaaaa',
  '黑': '#333333', '黑色': '#333333', 'black': '#333333',
};

/** echarts 5.x 默认饼图调色板（16 色，保证不重复） */
const ECHARTS_DEFAULT_PALETTE = [
  '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
  '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#5b8ff9',
  '#5ad8a6', '#5d7092', '#f6bd16', '#e86452', '#6dc8ec',
  '#945fb9',
];

/** 将颜色名解析为十六进制值，不在映射表里的原样返回（支持 #ff0000 格式） */
function resolveColor(name: string): string {
  const trimmed = name.trim();
  return COLOR_NAME_MAP[trimmed.toLowerCase()] || COLOR_NAME_MAP[trimmed] || trimmed;
}

/**
 * 为饼图每项分配唯一颜色（不重复）
 * @param items 数据项
 * @param colorMap 用户指定的分类→颜色映射（可选，key=label/key）
 * @returns 颜色数组，与 items 索引一一对应
 */
function assignPieColors(
  items: StatItem[],
  colorMap?: Record<string, string>,
): string[] {
  const used = new Set<string>();
  const result: string[] = [];
  // 1. 先应用用户指定的颜色（解析为十六进制），记录已使用
  const userAssigned: (string | undefined)[] = items.map((i) => {
    if (!colorMap) return undefined;
    const c = colorMap[i.label] || colorMap[i.key];
    if (!c) return undefined;
    const resolved = resolveColor(c);
    used.add(resolved.toLowerCase());
    return resolved;
  });
  // 2. 剩余未分配颜色的项，从 ECHARTS_DEFAULT_PALETTE 中取未使用的
  let paletteIdx = 0;
  for (let idx = 0; idx < items.length; idx++) {
    if (userAssigned[idx]) {
      result.push(userAssigned[idx]!);
      continue;
    }
    // 从调色板找一个未使用的颜色
    let picked: string | undefined;
    while (paletteIdx < ECHARTS_DEFAULT_PALETTE.length) {
      const candidate = ECHARTS_DEFAULT_PALETTE[paletteIdx++];
      if (!used.has(candidate.toLowerCase())) {
        picked = candidate;
        break;
      }
    }
    if (!picked) {
      // 调色板用完了：按 HSL 色相步进生成
      const hue = (paletteIdx * 137) % 360;
      picked = `hsl(${hue}, 65%, 58%)`;
      paletteIdx++;
    }
    used.add(picked.toLowerCase());
    result.push(picked);
  }
  return result;
}

@Injectable()
export class BillingStatsTool implements AiTool<typeof BILLING_STATS_SCHEMA, BillingStatsArgs> {
  private readonly logger = new Logger(BillingStatsTool.name);

  readonly toolName = 'queryBillingStats';
  readonly description = '账单金额统计（按平台/分类/月份/收支分组，生成 echarts 配置）';

  /** 账单统计意图关键字（与 prompts/router.md 保持一致） */
  private static readonly KEYWORDS: string[] = [
    '账单', '统计', '平台', '分类', '金额', '花了多少', '消费',
    '柱状图', '图表', '占比', '汇总', '总和', '多少元',
    '月份', '时间', '每月', '每年', '每月花费', '每年花费', '今年',
    '收入', '支出', '收支', '赚了', '花了',
    // 分布 / 结构 / 明细类（用户会问"分类分布"、"支出结构"、"按分类明细"等）
    '分布', '结构', '构成', '明细', '分类分布', '支出分布', '收入分布',
    '主要支出', '主要收入', '最高占比', '占比最高', '支出构成', '收入构成',
    // 按天 / 每日 / 每一天维度（用户问"本月每天支出""按日统计""每日明细""每一天"）
    '每天', '每日', '按天', '每一天', '每天支出', '每天收入', '每天花费', '每日花费',
    '每日明细', '每日统计', '按天统计', '按日统计', '每天明细', '每天账单', '每日账单',
    '本月每天', '本月每日', '本月每一天', '本月按天', '本月每日明细', '本月每天支出',
    '每日支出', '每日收入', '每日账单', '每天的账单', '每日金额', '每天金额',
  ];

  /**
   * 维度 → SQL 分组表达式白名单
   * 彻底杜绝 SQL 注入：dimension 不再通过字符串拼接进 SQL，而是从固定白名单取值。
   * （dimension 已被 zod enum 校验为 5 个固定值之一，此处 map 取值必定命中）
   */
  private static readonly DIMENSION_GROUP_EXPR: Record<Dimension, string> = {
    platform: 'billing.platform',
    billingType: 'billing.billingType',
    month: `FROM_UNIXTIME(billing.billingTime, '%Y-%m')`,
    day: `FROM_UNIXTIME(billing.billingTime, '%d')`,
    type: 'billing.type',
  };

  /** 维度 → quick_code groupCode 映射（month/day/type 维度无需 quick_code，直接用固定 label） */
  private static readonly DIMENSION_TO_GROUP: Record<Exclude<Dimension, 'month' | 'day' | 'type'>, string> = {
    platform: 'PLATFORM',
    billingType: 'BILLING_TYPE',
  };

  /** type 维度的固定 label 映射（INPUT/OUTPUT → 中文） */
  private static readonly TYPE_LABEL_MAP: Record<InOutType, string> = {
    INPUT: '收入',
    OUTPUT: '支出',
  };

  /** 单次统计返回的最大分组数（防止超大结果集撑爆 AI 上下文） */
  private static readonly MAX_GROUPS = 200;
  /** 单次查询超时时间（毫秒），防止慢 SQL 阻塞 AI 响应 */
  private static readonly QUERY_TIMEOUT_MS = 5000;

  /** billing-stats.md 原始内容缓存（不缓存替换后内容，确保日期随调用刷新） */
  private promptRawCache: string | null = null;

  constructor(
    @InjectRepository(Billing)
    private readonly billingRepository: Repository<Billing>,
    private readonly quickCodeService: QuickCodeService,
  ) {}

  // ================ AiTool 接口实现：isMatch ================
  isMatch(_lastUserMessage: string, allMessages: ChatMessage[]): boolean {
    // 从最后一条 user 消息开始，命中任一关键字即匹配
    for (let i = allMessages.length - 1; i >= 0; i--) {
      const m = allMessages[i];
      if (m.role !== 'user') continue;
      const text =
        typeof m.content === 'string'
          ? m.content
          : Array.isArray(m.parts)
            ? m.parts.filter((p) => p.type === 'text' && p.text).map((p) => p.text || '').join('')
            : '';
      if (BillingStatsTool.KEYWORDS.some((kw) => text.includes(kw))) return true;
    }
    return false;
  }

  // ================ AiTool 接口实现：loadSystemPrompt ================
  loadSystemPrompt(): string {
    const filePath = path.join(__dirname, '..', 'prompts', 'billing-stats.md');
    let content = this.promptRawCache;
    if (content === null) {
      content = fs.readFileSync(filePath, 'utf-8');
      this.promptRawCache = content;
      this.logger.log(`Loaded billing-stats prompt from ${filePath}`);
    }
    const now = new Date();
    const currentYear = now.getFullYear();
    const placeholders: Record<string, string | number> = {
      CURRENT_YEAR: currentYear,
      CURRENT_YEAR_LAST: currentYear - 1,
      CURRENT_MONTH: now.getMonth() + 1,
      TODAY: now.toISOString().slice(0, 10),
    };
    return content.replace(/\{([A-Z_]+)\}/g, (m, k: string) =>
      placeholders[k] != null ? String(placeholders[k]) : m,
    );
  }

  // ================ AiTool 接口实现：buildTool ================
  buildTool(userId?: string): DynamicStructuredTool {
    return tool(
      async (args) => this.execute(args, userId),
      {
        name: this.toolName,
        description:
          '查询账单金额统计。按指定维度（platform=平台，billingType=账单分类，month=按月份，day=按指定月内每天1-31号，type=按收支）对所有有效账单的 value 金额求和（SUM），返回各分组的金额、占比及 echarts 图表配置。支持按年份/月份筛选时间范围，支持按收支类型（INPUT=收入，OUTPUT=支出）筛选。支持相对时间范围 dateRange（today=今天，thisWeek=本周，thisMonth=本月，thisYear=本年），优先于 year/month。支持自定义图表颜色：color 参数设整体颜色，colors 参数设每个分类的颜色映射，colorRules 参数按数值大小着色（如超过100红色）。当用户询问"按平台/分类/月份/收支统计花了多少钱""今天花了多少""本周账单""本月支出""今年总收入""支出多少画饼图""收入支出对比""本月每天支出""每日明细""8月每天账单""超过100的用红色显示"等问题时调用此工具。默认生成柱状图，若用户指定图表类型则按指定生成。按日维度(day)必须指定 year+month；若未传则默认当前真实年/月。当指定了时间范围但该范围内无数据时，工具直接返回一句纯文本"今天/本周/本月/本年/X年X月没有找到数据"，不会查其他时间的数据。',
        schema: BILLING_STATS_SCHEMA,
      },     
    );
  }

  // ================ AiTool 接口实现：execute ================
  async execute(args: BillingStatsArgs, userId?: string): Promise<string> {
    // P0: 强制 userId 非空 —— AI 统计必须限定到当前登录用户，绝不允许跨用户查询（数据泄露）
    if (!userId) {
      throw new UnauthorizedException('用户未登录，无法执行账单统计');
    }
    const now = new Date();
    const realYear = now.getFullYear();
    const realMonth = now.getMonth() + 1;

    // ---------- 按日维度(day) 预处理：缺 year/month 自动补成当前真实年月 ----------
    // 用户说"这个月/本月每天支出"，AI 可能漏传年月 —— 直接补上，避免查不到或查错月份
    let { dimension, chartType = 'bar', year, month, type, dateRange } = args;
    if (dimension === 'day') {
      year = year ?? realYear;
      month = month ?? realMonth;
    }

    // P2: 审计日志 - 入口（userId 脱敏）
    this.logger.log(
      `[execute] start uid=${BillingStatsTool.maskUserId(userId)} ` +
        `dim=${dimension} year=${year ?? '-'} month=${month ?? '-'} type=${type ?? '-'}`,
    );

    const isMonthDim = dimension === 'month';
    const isDayDim = dimension === 'day';
    const isTypeDim = dimension === 'type';

    // 分组表达式从白名单取值，杜绝 SQL 注入（dimension 已被 zod enum 校验为 5 个固定值之一）
    const groupExpr = BillingStatsTool.DIMENSION_GROUP_EXPR[dimension];

    const qb = this.billingRepository
      .createQueryBuilder('billing')
      .select(`${groupExpr}`, 'key')
      .addSelect('SUM(billing.value)', 'sumValue')
      .where('billing.enabled = :enabled', { enabled: 'Y' })
      .andWhere(`${groupExpr} IS NOT NULL`);

    if (!isMonthDim && !isDayDim && !isTypeDim) {
      qb.andWhere(`${groupExpr} != ''`);
    }
    if (type) {
      qb.andWhere('billing.type = :type', { type });
    }
    // ---- 时间范围过滤：dateRange 优先于 year/month ----
    // dateRange（今天/本周/本月/本年）由工具自动计算起止时间戳，AI 只需传枚举值
    // 未传 dateRange 时回退到 year/month 精确筛选
    let timeDesc = ''; // 用于"无数据"提示
    if (dateRange) {
      const range = BillingStatsTool.calcDateRange(dateRange, now);
      qb.andWhere(
        'billing.billingTime >= :startSec AND billing.billingTime < :endSec',
        { startSec: range.startSec, endSec: range.endSec },
      );
      timeDesc = range.desc;
    } else if (year) {
      // day 维度必须强制精确到该月（不能按全年！）
      const startMonthIdx = (month ?? 1) - 1;
      const endMonthIdx = month ?? 12;
      const startSec = Math.floor(new Date(year, startMonthIdx, 1).getTime() / 1000);
      const endSec = isDayDim
        ? Math.floor(new Date(year, startMonthIdx + 1, 1).getTime() / 1000)
        : Math.floor(new Date(year, endMonthIdx, 1).getTime() / 1000);
      qb.andWhere(
        'billing.billingTime >= :startSec AND billing.billingTime < :endSec',
        { startSec, endSec },
      );
      timeDesc = year && month ? `${year}年${month}月` : year ? `${year}年` : `${month}月`;
    }
    // userId 已在入口校验非空，必须始终限定到当前用户（绝不允许跨用户查询）
    qb.andWhere('billing.userId = :userId', { userId });

    qb.groupBy(groupExpr);
    // ORDER BY 'key' 会触发 MariaDB ER_PARSE_ERROR（key 是保留字）。
    // 月份/日维度用分组表达式自身排序（天然按时间正序），其他维度按金额降序。
    if (isMonthDim || isDayDim) {
      qb.orderBy(groupExpr, 'ASC');
    } else {
      qb.orderBy('sumValue', 'DESC');
    }
    // P1: 限制返回分组数，防止超大结果集撑爆 AI 上下文
    qb.take(BillingStatsTool.MAX_GROUPS);

    // P1: 查询超时保护，防止慢 SQL 阻塞 AI 响应
    const rows = await this.withTimeout(
      qb.getRawMany<{ key: string; sumValue: string }>(),
      BillingStatsTool.QUERY_TIMEOUT_MS,
      'billingStats',
    );

    // ==================== 指定时间范围无数据：直接返回纯文本，不查其他时间 ====================
    // 用户需求：指定了时间范围（dateRange 或 year/month）就只查该范围，
    // 查不到直接返回"没有找到数据"，不查其他时间的数据
    if (rows.length === 0 && (dateRange || year || month)) {
      // P2: 审计日志 - 提前返回路径也要记录
      this.logger.log(
        `[execute] empty uid=${BillingStatsTool.maskUserId(userId)} dim=${dimension} ${timeDesc}无数据`,
      );
      return `${timeDesc}没有找到数据`;
    }

    // ---------------- label 映射 ----------------
    let labelMap = new Map<string, string>();
    if (isTypeDim) {
      labelMap = new Map(Object.entries(BillingStatsTool.TYPE_LABEL_MAP));
    } else if (!isMonthDim && !isDayDim) {
      // platform / billingType：查 quick_code
      const groupCode = BillingStatsTool.DIMENSION_TO_GROUP[dimension];
      const codes = await this.quickCodeService.findByGroupValue(groupCode);
      labelMap = new Map(codes.map((c) => [c.value, c.label]));
    }

    const items: StatItem[] = rows.map((r) => {
      let label: string;
      if (isDayDim) {
        // FROM_UNIXTIME '%d' 出来是 '01'..'31'，去掉前导零 + 加"日"，例如 01 → 1日
        const dayNum = parseInt(r.key, 10);
        label = `${dayNum}日`;
      } else if (isMonthDim) {
        label = r.key; // 例如 "2026-03"，保持原状更直观
      } else {
        label = labelMap.get(r.key) || r.key;
      }
      return {
        key: r.key,
        label,
        value: Number(r.sumValue) || 0,
      };
    });
    const total = items.reduce((s, i) => s + i.value, 0);
    const chartOption = items.length > 0
      ? this.buildChartOption(dimension, items, total, chartType, {
          year: year ?? null,
          month: month ?? null,
          color: args.color,
          colors: args.colors,
          colorRules: args.colorRules,
        })
      : null;

    const dimensionLabelMap: Record<Dimension, string> = {
      platform: '平台',
      billingType: '账单分类',
      month: '月份',
      day: '每日',
      type: '收支类型',
    };

    // allowedLabels: 提取所有分组的 label 去重清单（诊断用）
    const allowedLabels = Array.from(new Set(items.map((i) => i.label)));

    // replyText: 工具直接生成的完整回复文本（含文字分析 + <<<chart>>> 标记）
    // AI 只需原样转发 replyText，杜绝 AI 篡改 label / 简写 chartOption 的幻觉
    let replyText: string;
    if (items.length === 0) {
      replyText = '暂无账单数据';
    } else {
      const chartTypeName = chartType === 'pie' ? '饼图' : chartType === 'line' ? '折线图' : '柱状图';
      const dimLabel = dimensionLabelMap[dimension];
      const lines = items.map((i) => `${i.label}：${i.value.toFixed(2)} 元`);
      // 颜色规则摘要（用于回复文本中提示用户）
      let colorHint = '';
      if (args.colorRules && args.colorRules.length > 0) {
        const ruleDescs = args.colorRules.map((r) => {
          const colorName = r.color;
          if (r.gt !== undefined && r.lte !== undefined) return `${r.lte}~${r.gt}元${colorName}`;
          if (r.gt !== undefined) return `超过${r.gt}元${colorName}`;
          if (r.lte !== undefined) return `${r.lte}元以下${colorName}`;
          return colorName;
        });
        colorHint = `（${ruleDescs.join('，')}）`;
      }
      const chartJson = chartOption ? JSON.stringify(chartOption) : '';
      replyText =
        `你的账单按${dimLabel}统计如下${colorHint}：\n\n` +
        `${lines.join('\n')}\n` +
        `以下是${dimLabel}统计${chartTypeName}：\n` +
        (chartJson ? `<<<chart>>>${chartJson}<<<end>>>` : '');
    }

    // P2: 审计日志 - 出口（userId 脱敏 + 结果摘要 + label 清单，便于排查 AI 篡改幻觉）
    this.logger.log(
      `[execute] done uid=${BillingStatsTool.maskUserId(userId)} ` +
        `dim=${dimension} groups=${items.length} total=${total.toFixed(2)} ` +
        `labels=[${items.map((i) => `${i.label}:¥${i.value.toFixed(2)}`).join(', ')}]`,
    );

    return JSON.stringify({
      replyText,
      dimension,
      dimensionLabel: dimensionLabelMap[dimension],
      type: type || null,
      typeLabel: type ? BillingStatsTool.TYPE_LABEL_MAP[type] : null,
      year: year || null,
      month: month || null,
      allowedLabels,
      items,
      total: Number(total.toFixed(2)),
      chartOption,
    });
  }

  // ================ 辅助方法：相对时间范围计算 ================
  /**
   * 计算相对时间范围的起止秒级时间戳
   * - today: 今天 00:00:00 ~ 明天 00:00:00
   * - thisWeek: 本周一 00:00:00 ~ 下周一 00:00:00（中国习惯周一为一周开始）
   * - thisMonth: 本月1日 00:00:00 ~ 下月1日 00:00:00
   * - thisYear: 本年1月1日 00:00:00 ~ 明年1月1日 00:00:00
   */
  private static calcDateRange(
    range: 'today' | 'thisWeek' | 'thisMonth' | 'thisYear',
    now: Date,
  ): { startSec: number; endSec: number; desc: string } {
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    const dayOfWeek = now.getDay(); // 0=周日, 1=周一, ..., 6=周六
    switch (range) {
      case 'today': {
        return {
          startSec: Math.floor(new Date(y, m, d).getTime() / 1000),
          endSec: Math.floor(new Date(y, m, d + 1).getTime() / 1000),
          desc: '今天',
        };
      }
      case 'thisWeek': {
        // 周一为一周开始：dayOfWeek=0(周日)时偏移-6，其余为 1-dayOfWeek
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        return {
          startSec: Math.floor(new Date(y, m, d + mondayOffset).getTime() / 1000),
          endSec: Math.floor(new Date(y, m, d + mondayOffset + 7).getTime() / 1000),
          desc: '本周',
        };
      }
      case 'thisMonth': {
        return {
          startSec: Math.floor(new Date(y, m, 1).getTime() / 1000),
          endSec: Math.floor(new Date(y, m + 1, 1).getTime() / 1000),
          desc: '本月',
        };
      }
      case 'thisYear': {
        return {
          startSec: Math.floor(new Date(y, 0, 1).getTime() / 1000),
          endSec: Math.floor(new Date(y + 1, 0, 1).getTime() / 1000),
          desc: '本年',
        };
      }
      default:
        return { startSec: 0, endSec: 0, desc: '' };
    }
  }

  // ================ 辅助方法：查询超时包装 ================
  /** P1: 查询超时包装 —— 防止慢 SQL 阻塞 AI 响应，超时抛 Error 由上层捕获 */
  private async withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        p,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`${label} 查询超时(${ms}ms)`)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // ================ 辅助方法：userId 脱敏 ================
  /** P2: userId 脱敏（日志用）—— 只保留前4后4，中间用 **** 代替 */
  private static maskUserId(userId: string): string {
    if (userId.length <= 8) return userId.slice(0, 2) + '****';
    return userId.slice(0, 4) + '****' + userId.slice(-4);
  }

  // ================ echarts option 构造 ================
  private buildChartOption(
    dimension: Dimension,
    items: StatItem[],
    total: number,
    chartType: ChartType,
    opts?: {
      year: number | null;
      month: number | null;
      color?: string;
      colors?: Record<string, string>;
      colorRules?: Array<{ gt?: number; lte?: number; color: string }>;
    },
  ) {
    const labels = items.map((i) => i.label);
    const values = items.map((i) => Number(i.value.toFixed(2)));
    const year = opts?.year;
    const month = opts?.month;
    const dayTitleSuffix =
      dimension === 'day' && year && month ? `（${year}年${month}月）` : '';
    const titleMap: Record<Dimension, string> = {
      platform: '账单金额按平台统计',
      billingType: '账单金额按分类统计',
      month: '账单金额按月份统计',
      day: `账单金额每日统计${dayTitleSuffix}`,
      type: '账单金额按收支类型统计',
    };
    const title = {
      text: titleMap[dimension],
      left: 'center',
      textStyle: { fontSize: 14, fontWeight: 600 },
    };

    // 按日维度不适合饼图（31天会很难读），强制转为 bar
    const effectiveChartType: ChartType =
      dimension === 'day' && chartType === 'pie' ? 'bar' : chartType;

    // ---- 颜色解析 ----
    const colorMap = opts?.colors;
    const hasColorMap = colorMap && Object.keys(colorMap).length > 0;
    // 每个 item 的解析后颜色（从 colors 映射查 label 或 key）
    const resolvedItemColors = hasColorMap
      ? items.map((i) => {
          const c = colorMap[i.label] || colorMap[i.key];
          return c ? resolveColor(c) : undefined;
        })
      : items.map(() => undefined);
    // 整体单一颜色
    const resolvedSingleColor = opts?.color ? resolveColor(opts.color) : undefined;

    if (effectiveChartType === 'pie') {
      // 饼图：使用 assignPieColors 分配唯一不重复的颜色
      // 用户可以用 colors 指定部分/全部分类的颜色，未指定的从 echarts 调色板取不冲突的颜色
      // 整体单一颜色(color)对饼图无意义（会导致所有扇区同色），这里忽略它
      const pieColors = assignPieColors(items, opts?.colors);
      return {
        title,
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => {
            const v = Number(params.value);
            const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
            return `${params.name}<br/>金额：¥${v.toFixed(2)}<br/>占比：${pct}%`;
          },
        },
        legend: { orient: 'vertical', left: 'left', top: 'middle' },
        series: [
          {
            name: '金额',
            type: 'pie',
            radius: '50%',
            data: items.map((i, idx) => ({
              name: i.label,
              value: Number(i.value.toFixed(2)),
              itemStyle: { color: pieColors[idx] },
            })),
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
            label: { formatter: '{b}: ¥{c}' },
          },
        ],
      };
    }

    const isLine = effectiveChartType === 'line';
    const isDay = dimension === 'day';

    // ---- colorRules 数值着色：为每个数据点计算颜色（优先级最高，覆盖 color/colors） ----
    // 直接在 data 数组逐项设 itemStyle.color，比 visualMap 更可靠：
    // visualMap 依赖 ECharts 运行时正确解析 piecewise 规则，且可能被 series.itemStyle 覆盖。
    // 把颜色写死在 data 里，不依赖任何运行时映射。
    const hasColorRules = opts?.colorRules && opts.colorRules.length > 0;
    let perItemColorByRule: (string | undefined)[] = items.map(() => undefined);
    if (hasColorRules) {
      // 按 gt 从大到小排序，确保高阈值规则先匹配
      const sortedRules = [...opts.colorRules!].sort(
        (a, b) => (b.gt ?? -Infinity) - (a.gt ?? -Infinity),
      );
      perItemColorByRule = items.map((item) => {
        for (const rule of sortedRules) {
          if (rule.gt !== undefined && item.value > rule.gt) {
            // 如果同时有 lte 约束，检查是否 <= lte
            if (rule.lte !== undefined && item.value > rule.lte) continue;
            return resolveColor(rule.color);
          }
          if (rule.lte !== undefined && item.value <= rule.lte && rule.gt === undefined) {
            return resolveColor(rule.color);
          }
        }
        return undefined; // 不匹配任何规则 → 用默认色
      });
    }

    // bar/line: 如果有 colors 映射，每个柱子单独设色（data 用对象数组含 itemStyle）
    const hasPerItemColor =
      hasColorMap && resolvedItemColors.some((c) => c !== undefined);
    // 逐项构建 series data：优先 colorRules > colors 映射 > 未指定则 undefined
    const seriesData = (hasColorRules || hasPerItemColor)
      ? values.map((v, i) => {
          const colorFromRule = perItemColorByRule[i];
          const colorFromMap = resolvedItemColors[i];
          const finalColor = colorFromRule || colorFromMap;
          return finalColor
            ? { value: v, itemStyle: { color: finalColor, borderRadius: isLine ? undefined : [4, 4, 0, 0] } }
            : v;
        })
      : values;
    const seriesItemStyle = (hasColorRules || hasPerItemColor)
      ? undefined // 已在 data 逐项设色，不设全局 itemStyle（避免覆盖逐项颜色）
      : resolvedSingleColor
        ? isLine
          ? { color: resolvedSingleColor }
          : { color: resolvedSingleColor, borderRadius: [4, 4, 0, 0] }
        : isLine
          ? { color: '#5470c6' }
          : { color: '#5470c6', borderRadius: [4, 4, 0, 0] };

    const option: Record<string, unknown> = {
      title,
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: isLine ? 'line' : 'shadow' },
        formatter: (params: any) => {
          const p = Array.isArray(params) ? params[0] : params;
          const v = Number(p.value);
          const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
          return `${p.name}<br/>金额：¥${v.toFixed(2)}<br/>占比：${pct}%`;
        },
      },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: {
          interval: 0,
          // 按日维度：如果日期 > 16 天，则旋转 45° 避免重叠；其他维度 >6 项才轻度旋转 30°
          rotate: isDay ? (labels.length > 16 ? 45 : 0) : labels.length > 6 ? 30 : 0,
        },
      },
      yAxis: {
        type: 'value',
        name: '金额(元)',
        axisLabel: { formatter: '{value}' },
      },
      series: [
        {
          name: '金额',
          type: isLine ? 'line' : 'bar',
          data: seriesData,
          smooth: isLine,
          itemStyle: seriesItemStyle,
          areaStyle: isLine ? { opacity: 0.15 } : undefined,
          label: {
            show: true,
            position: 'top',
            formatter: (p: any) => `¥${Number(p.value).toFixed(2)}`,
          },
        },
      ],
    };

    // visualMap 仅作为图例指示器（颜色已在 data 数组中逐项设好，不依赖 visualMap 着色）
    // 保留 visualMap 让用户看到颜色规则说明（右下角的图例块）
    if (opts?.colorRules && opts.colorRules.length > 0) {
      const sortedRules = [...opts.colorRules].sort(
        (a, b) => (b.gt ?? -Infinity) - (a.gt ?? -Infinity),
      );
      const pieces = sortedRules.map((rule, idx) => {
        const piece: Record<string, unknown> = { color: resolveColor(rule.color) };
        if (rule.gt !== undefined) piece.gt = rule.gt;
        if (rule.lte !== undefined) {
          piece.lte = rule.lte;
        } else if (idx > 0 && sortedRules[idx - 1].gt !== undefined) {
          piece.lte = sortedRules[idx - 1].gt;
        }
        return piece;
      });
      option.visualMap = {
        type: 'piecewise',
        pieces,
        outOfRange: { color: '#5470c6' },
        show: true,
        right: 10,
        top: 'middle',
        textStyle: { fontSize: 11 },
      };
    }

    return option;
  }
}
