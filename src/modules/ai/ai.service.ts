import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { ChatOpenAI } from '@langchain/openai';
import {
  BaseMessage,
  HumanMessage,
  AIMessage,
  AIMessageChunk,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { tool, DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import { Billing } from '@app/modules/billing/billing.entity';
import { QuickCodeService } from '@app/modules/quickCode/quickCode.service';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content?: string;
  parts?: { type: string; text?: string }[];
}

type Dimension = 'platform' | 'billingType' | 'month';

/** 图表类型：bar=柱状图(默认)，line=折线图，pie=饼图 */
type ChartType = 'bar' | 'line' | 'pie';

interface StatItem {
  key: string;
  label: string;
  value: number;
}

/**
 * AI 服务：基于 langchain.js 的 ChatOpenAI 接入 DeepSeek（OpenAI 兼容协议）
 * 支持工具调用（queryBillingStats 查询账单统计 + 生成 echarts 柱状图配置）
 * 流式输出 token（纯文本），由 controller 直接写入响应
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private model: ChatOpenAI | null = null;

  /** 维度 → quick_code groupCode 映射（month 维度无需 quick_code，直接用月份字符串） */
  private static readonly DIMENSION_TO_GROUP: Record<Exclude<Dimension, 'month'>, string> = {
    platform: 'PLATFORM',
    billingType: 'BILLING_TYPE',
  };

  /**
   * 账单统计意图关键字（与 prompts/router.md 保持一致）
   * 命中任一关键字 → 走统计工具流程；否则普通对话
   */
  private static readonly BILLING_KEYWORDS = [
    '账单', '统计', '平台', '分类', '金额', '花了多少', '消费',
    '柱状图', '图表', '占比', '汇总', '总和', '多少元',
    '月份', '时间', '每月', '每年',
  ];

  /** 账单统计 system prompt 缓存（从 prompts/billing-stats.md 读取） */
  private billingStatsPromptCache: string | null = null;

  constructor(
    private config: ConfigService,
    @InjectRepository(Billing)
    private billingRepository: Repository<Billing>,
    private quickCodeService: QuickCodeService,
  ) {}

  /** 懒加载模型实例（首次调用时创建，复用连接） */
  private getModel(): ChatOpenAI {
    if (!this.model) {
      const apiKey = this.config.get<string>('DEEPSEEK_API_KEY');
      const baseURL =
        this.config.get<string>('DEEPSEEK_BASE_URL') ||
        'https://api.deepseek.com/v1';
      const modelName =
        this.config.get<string>('DEEPSEEK_MODEL') || 'deepseek-chat';
      this.model = new ChatOpenAI({
        apiKey,
        modelName,
        streaming: true,
        temperature: 0.7,
        configuration: { baseURL },
      });
      this.logger.log(
        `AI model initialized: ${modelName} @ ${baseURL} (apiKey: ${apiKey ? `set(len=${apiKey.length})` : 'MISSING'})`,
      );
    }
    return this.model;
  }

  /** 从消息中提取文本内容（兼容 v4 parts 数组与 v3 content 字符串） */
  private extractContent(m: ChatMessage): string {
    if (typeof m.content === 'string' && m.content) {
      return m.content;
    }
    if (Array.isArray(m.parts)) {
      return m.parts
        .filter((p) => p.type === 'text' && p.text)
        .map((p) => p.text || '')
        .join('');
    }
    return '';
  }

  /** 懒加载账单统计 system prompt（从 prompts/billing-stats.md 读取，缓存） */
  private loadBillingStatsPrompt(): string {
    if (this.billingStatsPromptCache === null) {
      const filePath = path.join(__dirname, 'prompts', 'billing-stats.md');
      this.billingStatsPromptCache = fs.readFileSync(filePath, 'utf-8');
      this.logger.log(`Loaded billing-stats prompt from ${filePath}`);
    }
    return this.billingStatsPromptCache;
  }

  /**
   * 账单统计意图判断：取最后一条 user 消息，命中任一关键字 → true
   * 关键字与 prompts/router.md 保持一致
   */
  private isBillingStatsIntent(messages: ChatMessage[]): boolean {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        const text = this.extractContent(messages[i]);
        return AiService.BILLING_KEYWORDS.some((kw) => text.includes(kw));
      }
    }
    return false;
  }

  /** 把对话消息转成 langchain 消息对象 */
  private toLangchainMessages(messages: ChatMessage[]) {
    return messages.map((m) => {
      const content = this.extractContent(m);
      switch (m.role) {
        case 'system':
          return new SystemMessage(content);
        case 'assistant':
          return new AIMessage(content);
        default:
          return new HumanMessage(content);
      }
    });
  }

  /** 从 stream chunk 提取文本（content 可能是 string 或 ContentPart[]） */
  private extractText(chunk: AIMessageChunk): string {
    const content = chunk.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((c: any) => (typeof c === 'string' ? c : c?.text || ''))
        .join('');
    }
    return '';
  }

  /**
   * 构造 queryBillingStats 工具（每请求重建以闭包绑定 userId）
   * tool() 仅元数据封装，无网络开销
   */
  private buildTool(userId?: string): DynamicStructuredTool {
    return tool(
      async ({ dimension, chartType, year, month }) =>
        this.executeBillingStats(dimension, userId, chartType, year, month),
      {
        name: 'queryBillingStats',
        description:
          '查询账单金额统计。按指定维度（platform=平台，billingType=账单分类，month=按月份）对所有有效账单的 value 金额求和（SUM），返回各分组的金额、占比及 echarts 图表配置。支持按年份/月份筛选时间范围。当用户询问"按平台/分类/月份统计花了多少钱""今年3月账单""画个柱状图/饼图/折线图"等问题时调用此工具。默认生成柱状图，若用户指定图表类型则按指定生成。',
        schema: z.object({
          dimension: z
            .enum(['platform', 'billingType', 'month'])
            .describe(
              "统计维度：'platform'=按平台，'billingType'=按账单分类，'month'=按月份分组",
            ),
          chartType: z
            .enum(['bar', 'line', 'pie'])
            .optional()
            .describe(
              "图表类型：'bar'=柱状图(默认)，'line'=折线图，'pie'=饼图。用户指定时按指定类型生成，未指定则用 bar",
            ),
          year: z
            .number()
            .int()
            .optional()
            .describe('筛选年份，如 2024。不传则不按年筛选'),
          month: z
            .number()
            .int()
            .min(1)
            .max(12)
            .optional()
            .describe('筛选月份(1-12)，需配合 year 使用，如 year=2024&month=3 表示 2024年3月'),
        }),
      },
    );
  }

  /**
   * 执行账单统计查询
   * - dimension='month' 时按 FROM_UNIXTIME(billingTime,'%Y-%m') 分组，label 直接用月份字符串
   * - year/month 筛选时间范围（基于 billingTime 秒级时间戳）
   * - 过滤 enabled='Y'，可选按 userId 过滤
   */
  private async executeBillingStats(
    dimension: Dimension,
    userId?: string,
    chartType: ChartType = 'bar',
    year?: number,
    month?: number,
  ): Promise<string> {
    // 分组表达式：month 维度按月份分组，其他按对应列
    const isMonthDim = dimension === 'month';
    const groupExpr = isMonthDim
      ? `FROM_UNIXTIME(billing.billingTime, '%Y-%m')`
      : `billing.${dimension}`;

    const qb = this.billingRepository
      .createQueryBuilder('billing')
      .select(`${groupExpr}`, 'key')
      .addSelect('SUM(billing.value)', 'sumValue')
      .where('billing.enabled = :enabled', { enabled: 'Y' })
      .andWhere(`${groupExpr} IS NOT NULL`);

    if (!isMonthDim) {
      // platform/billingType 可能为空字符串，过滤；月份分组无需此过滤
      qb.andWhere(`${groupExpr} != ''`);
    }

    // 时间范围筛选（基于 billingTime 秒级时间戳）
    if (year) {
      const startSec = Math.floor(
        new Date(year, (month || 1) - 1, 1).getTime() / 1000,
      );
      const endSec = month
        ? Math.floor(new Date(year, month, 1).getTime() / 1000) // 当月下月1日
        : Math.floor(new Date(year + 1, 0, 1).getTime() / 1000); // 次年1月1日
      qb.andWhere(
        'billing.billingTime >= :startSec AND billing.billingTime < :endSec',
        { startSec, endSec },
      );
    }

    if (userId) {
      qb.andWhere('billing.userId = :userId', { userId });
    }

    qb.groupBy(groupExpr);
    // 月份维度按时间正序，其他按金额降序。
    // 注意：不能用 orderBy('key') —— TypeORM 不会对 orderBy 的裸字符串加反引号，
    // 而 `key` 是 MariaDB/MySQL 保留字，ORDER BY key ASC 会触发 ER_PARSE_ERROR。
    // 月份维度改为按分组表达式本身排序（'YYYY-MM' 字符串天然按时间正序）。
    if (isMonthDim) {
      qb.orderBy(groupExpr, 'ASC');
    } else {
      qb.orderBy('sumValue', 'DESC');
    }

    // getRawMany 绕过 transformer，value 原始是 string
    const rows = await qb.getRawMany<{ key: string; sumValue: string }>();

    // label 映射：month 维度直接用 key（'2024-03'），其他查 quick_code
    let labelMap = new Map<string, string>();
    if (!isMonthDim) {
      const groupCode = AiService.DIMENSION_TO_GROUP[dimension];
      const codes = await this.quickCodeService.findByGroupValue(groupCode);
      labelMap = new Map(codes.map((c) => [c.value, c.label]));
    }

    const items: StatItem[] = rows.map((r) => ({
      key: r.key,
      label: labelMap.get(r.key) || r.key,
      value: Number(r.sumValue) || 0,
    }));
    const total = items.reduce((s, i) => s + i.value, 0);

    const chartOption =
      items.length > 0
        ? this.buildChartOption(dimension, items, total, chartType)
        : null;

    const dimensionLabelMap: Record<Dimension, string> = {
      platform: '平台',
      billingType: '账单分类',
      month: '月份',
    };
    const result = {
      dimension,
      dimensionLabel: dimensionLabelMap[dimension],
      year: year || null,
      month: month || null,
      items,
      total: Number(total.toFixed(2)),
      chartOption,
    };
    return JSON.stringify(result);
  }

  /** 拼装 echarts option（支持柱状图/折线图/饼图） */
  private buildChartOption(
    dimension: Dimension,
    items: StatItem[],
    total: number,
    chartType: ChartType,
  ) {
    const labels = items.map((i) => i.label);
    const values = items.map((i) => Number(i.value.toFixed(2)));
    const titleMap: Record<Dimension, string> = {
      platform: '账单金额按平台统计',
      billingType: '账单金额按分类统计',
      month: '账单金额按月份统计',
    };
    const title = {
      text: titleMap[dimension],
      left: 'center',
      textStyle: { fontSize: 14, fontWeight: 600 },
    };

    // 饼图：独立的 series 结构
    if (chartType === 'pie') {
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
            label: {
              formatter: '{b}: ¥{c}',
            },
          },
        ],
      };
    }

    // 柱状图 / 折线图：共用 xAxis/yAxis 结构，仅 series.type 不同
    const isLine = chartType === 'line';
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
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { interval: 0, rotate: labels.length > 6 ? 30 : 0 },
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

  /**
   * 流式对话：逐 token 回调（纯文本，无工具）
   * @param messages 完整对话历史（v4 UIMessage 或 v3 格式）
   * @param onToken 每个 token 的回调
   */
  async streamChat(
    messages: ChatMessage[],
    onToken: (token: string) => void,
  ): Promise<void> {
    const model = this.getModel();
    const langchainMessages = this.toLangchainMessages(messages);
    const stream = await model.stream(langchainMessages);
    for await (const chunk of stream) {
      const text = this.extractText(chunk);
      if (text) {
        onToken(text);
      }
    }
  }

  /**
   * 带工具调用的流式对话
   * 1. bindTools([queryBillingStats]) + 注入 system prompt
   * 2. 循环 stream：chunk.content 文本 → onToken；tool_call_chunks → concat 累积
   * 3. stream 结束：finalChunk.tool_calls 有值 → 执行工具回填 ToolMessage → 下一轮；无值 → 结束
   * @param userId 可选，过滤当前用户账单
   * @param maxRounds 最大工具调用轮数，默认 5
   */
  async streamChatWithTools(
    messages: ChatMessage[],
    onToken: (token: string) => void,
    userId?: string,
    maxRounds = 5,
  ): Promise<void> {
    const bound = this.getModel().bindTools([this.buildTool(userId)]);
    let conversation: BaseMessage[] = this.toLangchainMessages(messages);

    // 注入/替换 system prompt 到首位
    if (conversation[0] instanceof SystemMessage) {
      conversation[0] = new SystemMessage(this.loadBillingStatsPrompt());
    } else {
      conversation.unshift(new SystemMessage(this.loadBillingStatsPrompt()));
    }

    for (let round = 0; round <= maxRounds; round++) {
      const stream = await bound.stream(conversation);

      let finalChunk: AIMessageChunk | null = null;
      let toolStarted = false;

      for await (const chunk of stream) {
        finalChunk = finalChunk ? finalChunk.concat(chunk) : chunk;

        // 文本 token 直转 onToken
        const text = this.extractText(chunk);
        if (text) {
          onToken(text);
        }

        // 检测到 tool_call_chunks（模型决定调用工具时通常无文本）
        if (
          !toolStarted &&
          chunk.tool_call_chunks &&
          chunk.tool_call_chunks.length > 0
        ) {
          toolStarted = true;
          onToken('\n> 正在查询账单统计...\n\n');
        }
      }

      // concat 后自动填充 tool_calls
      const toolCalls = finalChunk?.tool_calls || [];

      if (toolCalls.length === 0) {
        // 无工具调用，本轮文本已流式输出，结束
        return;
      }

      // 有工具调用，回填 AIMessage(带 tool_calls) + 执行工具构造 ToolMessage
      conversation.push(
        new AIMessage({
          content: typeof finalChunk?.content === 'string' ? finalChunk.content : '',
          tool_calls: toolCalls,
        }),
      );

      for (const tc of toolCalls) {
        if (tc.name !== 'queryBillingStats') {
          conversation.push(
            new ToolMessage({
              content: `未知工具: ${tc.name}`,
              tool_call_id: tc.id || '',
              status: 'error',
            }),
          );
          continue;
        }
        try {
          const args = (tc.args || {}) as {
            dimension: Dimension;
            chartType?: ChartType;
            year?: number;
            month?: number;
          };
          const result = await this.executeBillingStats(
            args.dimension,
            userId,
            args.chartType,
            args.year,
            args.month,
          );
          conversation.push(
            new ToolMessage({
              content: result,
              tool_call_id: tc.id || '',
              name: 'queryBillingStats',
              status: 'success',
            }),
          );
        } catch (err: any) {
          this.logger.error('queryBillingStats 执行失败: %s', err?.message);
          conversation.push(
            new ToolMessage({
              content: `工具执行失败: ${err?.message || '未知错误'}`,
              tool_call_id: tc.id || '',
              name: 'queryBillingStats',
              status: 'error',
            }),
          );
        }
      }
      // 进入下一轮：模型根据 ToolMessage 生成最终回复（含 <<<chart>>> 标记）
    }

    onToken('\n[已达到最大工具调用轮数，停止迭代]');
  }

  /**
   * 统一对话入口：根据关键字路由判断
   * - 命中账单统计关键字 → streamChatWithTools（绑工具 + 注入 billing-stats.md）
   * - 否则 → streamChat（普通对话，无工具无统计 prompt）
   * @param userId 可选，过滤当前用户账单
   */
  async streamChatAuto(
    messages: ChatMessage[],
    onToken: (token: string) => void,
    userId?: string,
  ): Promise<void> {
    if (this.isBillingStatsIntent(messages)) {
      this.logger.log('检测到账单统计意图，走工具流程');
      return this.streamChatWithTools(messages, onToken, userId);
    }
    return this.streamChat(messages, onToken);
  }
}
