/**
 * 账单统计工具（queryBillingStats）
 * 自洽封装：意图识别 → prompt 注入 → 工具定义 → 执行 → 生成 echarts option
 *
 * 所有账单统计相关的逻辑集中在此处，不再散落在 ai.service.ts 里。
 * 加新工具只需模仿此文件，实现 AiTool 接口即可。
 */
import { Injectable, Logger } from '@nestjs/common';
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
});

export type BillingStatsArgs = z.infer<typeof BILLING_STATS_SCHEMA>;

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
          '查询账单金额统计。按指定维度（platform=平台，billingType=账单分类，month=按月份，day=按指定月内每天1-31号，type=按收支）对所有有效账单的 value 金额求和（SUM），返回各分组的金额、占比及 echarts 图表配置。支持按年份/月份筛选时间范围，支持按收支类型（INPUT=收入，OUTPUT=支出）筛选。当用户询问"按平台/分类/月份/收支统计花了多少钱""今年3月账单""今年总收入多少""支出多少画饼图""收入支出对比""本月每天支出""本月按天统计""每日明细""8月每天账单"等问题时调用此工具。默认生成柱状图，若用户指定图表类型则按指定生成。按日维度(day)必须指定 year+month；若未传则默认当前真实年/月；该月无数据时工具直接返回一句纯文本"X年X月没有找到数据"。',
        schema: BILLING_STATS_SCHEMA,
      },
    );
  }

  // ================ AiTool 接口实现：execute ================
  async execute(args: BillingStatsArgs, userId?: string): Promise<string> {
    const now = new Date();
    const realYear = now.getFullYear();
    const realMonth = now.getMonth() + 1;

    // ---------- 按日维度(day) 预处理：缺 year/month 自动补成当前真实年月 ----------
    // 用户说"这个月/本月每天支出"，AI 可能漏传年月 —— 直接补上，避免查不到或查错月份
    let { dimension, chartType = 'bar', year, month, type } = args;
    if (dimension === 'day') {
      year = year ?? realYear;
      month = month ?? realMonth;
    }

    const isMonthDim = dimension === 'month';
    const isDayDim = dimension === 'day';
    const isTypeDim = dimension === 'type';

    // month 维度按 YYYY-MM 分组；day 维度按日号(%d)分组；其他维度按实体列名分组
    const groupExpr = isMonthDim
      ? `FROM_UNIXTIME(billing.billingTime, '%Y-%m')`
      : isDayDim
        ? `FROM_UNIXTIME(billing.billingTime, '%d')`
        : `billing.${dimension}`;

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
    if (year) {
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
    }
    if (userId) {
      qb.andWhere('billing.userId = :userId', { userId });
    }

    qb.groupBy(groupExpr);
    // ORDER BY 'key' 会触发 MariaDB ER_PARSE_ERROR（key 是保留字）。
    // 月份/日维度用分组表达式自身排序（天然按时间正序），其他维度按金额降序。
    if (isMonthDim || isDayDim) {
      qb.orderBy(groupExpr, 'ASC');
    } else {
      qb.orderBy('sumValue', 'DESC');
    }

    const rows = await qb.getRawMany<{ key: string; sumValue: string }>();

    // ==================== 按日维度(day)：该月无数据直接返回纯文本，AI 原样回复 ====================
    // 用户需求："如果找不到这个月，就直接回这个月没有找到数据，这个月要判断成现在这一个月份"
    if (isDayDim && rows.length === 0) {
      return `${year}年${month}月没有找到数据`;
    }

    // ---------------- warning 回退保护（按日维度单独处理，不再走 warning） ----------------
    // 当传了 year/month 但无数据时，探测是否存在其他年份数据并提示 AI 重试。
    let warning: string | null = null;
    if (!isDayDim && (year || month) && rows.length === 0) {
      const probeQb = this.billingRepository
        .createQueryBuilder('billing')
        .select('COUNT(*)', 'c')
        .addSelect('MIN(billing.billingTime)', 'minT')
        .addSelect('MAX(billing.billingTime)', 'maxT')
        .where('billing.enabled = :enabled', { enabled: 'Y' });
      if (!isMonthDim && !isTypeDim) {
        probeQb.andWhere(`${groupExpr} IS NOT NULL AND ${groupExpr} != ''`);
      }
      if (type) probeQb.andWhere('billing.type = :type', { type });
      if (userId) probeQb.andWhere('billing.userId = :userId', { userId });
      const probe = await probeQb.getRawOne<{ c: string; minT: number | null; maxT: number | null }>();
      const hasAny = Number(probe?.c ?? 0) > 0;
      if (hasAny && probe?.minT && probe?.maxT) {
        const minYear = new Date(probe.minT * 1000).getFullYear();
        const maxYear = new Date(probe.maxT * 1000).getFullYear();
        warning =
          `你传入的 year=${year ?? '未传'}${month ? `,month=${month}` : ''} 无账单数据，` +
          `但数据库实际存在账单（年份范围 ${minYear}-${maxYear}，当前真实今年=${realYear}）。` +
          `建议：去掉 year/month 筛选项看全量数据，或改为 year=${realYear}（今年）重试，或改用 ${minYear}~${maxYear} 中存在的年份。`;
      }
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
      ? this.buildChartOption(dimension, items, total, chartType, { year: year ?? null, month: month ?? null })
      : null;

    const dimensionLabelMap: Record<Dimension, string> = {
      platform: '平台',
      billingType: '账单分类',
      month: '月份',
      day: '每日',
      type: '收支类型',
    };

    return JSON.stringify({
      dimension,
      dimensionLabel: dimensionLabelMap[dimension],
      type: type || null,
      typeLabel: type ? BillingStatsTool.TYPE_LABEL_MAP[type] : null,
      year: year || null,
      month: month || null,
      items,
      total: Number(total.toFixed(2)),
      chartOption,
      warning,
    });
  }

  // ================ echarts option 构造 ================
  private buildChartOption(
    dimension: Dimension,
    items: StatItem[],
    total: number,
    chartType: ChartType,
    opts?: { year: number | null; month: number | null },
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

    if (effectiveChartType === 'pie') {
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
            data: items.map((i) => ({
              name: i.label,
              value: Number(i.value.toFixed(2)),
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
    return {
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
          data: values,
          smooth: isLine,
          itemStyle: isLine
            ? { color: '#5470c6' }
            : { color: '#5470c6', borderRadius: [4, 4, 0, 0] },
          areaStyle: isLine ? { opacity: 0.15 } : undefined,
          label: {
            show: true,
            position: 'top',
            formatter: (p: any) => `¥${Number(p.value).toFixed(2)}`,
          },
        },
      ],
    };
  }
}
