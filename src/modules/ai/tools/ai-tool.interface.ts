/**
 * AI 工具共享类型（所有新增工具都必须实现 AiTool 接口）
 *
 * 新增工具步骤：
 *   1. 新建 src/modules/ai/tools/xxx.tool.ts  export class XxxTool implements AiTool {...}
 *   2. 在 ai.module.ts providers 中注册 XxxTool
 *   3. 在 ai.service.ts 里注入并调用 registerTool(new XxxTool())
 * 即可自动完成：意图识别 → prompt 注入 → 工具 bind → 工具执行 全链路
 */
import type { DynamicStructuredTool } from '@langchain/core/tools';
import type { z } from 'zod';

/** 对话消息格式（兼容 v3 content/v4 parts） */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content?: string;
  parts?: { type: string; text?: string }[];
}

/**
 * 所有 AI 工具必须实现的统一接口
 *
 * 设计原则：
 * - 每个工具的"数据依赖（Repository/Service 注入）"、"意图识别"、"system prompt"、"工具定义"、"工具执行" 全部自洽地封装在自己的 .tool.ts 文件里
 * - AiService 只做通用调度：按 isMatch 路由、按 loadSystemPrompt 注入 system、按 buildTool 绑工具、按 execute 执行
 * - 工具之间完全解耦，加新工具不需要改 AiService 超过 2 行代码（注入 + register）
 */
export interface AiTool<
  TSchema extends z.ZodObject<any> = z.ZodObject<any>,
  TArgs = z.infer<TSchema>,
> {
  /** 工具唯一名字（必须和 langchain DynamicStructuredTool 的 name 相同，如 'queryBillingStats'） */
  readonly toolName: string;

  /** 工具描述（给 AiService 日志用） */
  readonly description?: string;

  /**
   * 意图识别：用户最后一条消息命中 → 走该工具流程（等价于旧代码的 BILLING_KEYWORDS.some）
   * AiService 会按注册顺序 isMatch，命中第一个就走该工具。
   * 返回 true 即启用本工具：注入 system prompt + bind 本工具 + 允许执行
   */
  isMatch(lastUserMessage: string, allMessages: ChatMessage[]): boolean;

  /**
   * 加载本工具的 system prompt（调用方：AiService 对话开始时注入/替换为 SystemMessage）
   * - 允许内部做占位符替换（如 {CURRENT_YEAR} → 真实年份）
   * - 允许懒加载、允许读 prompts/xxx.md 文件
   */
  loadSystemPrompt(): string;

  /**
   * 构造 langchain DynamicStructuredTool（调用方：AiService 每轮对话前 bindTools）
   * @param userId 可选，通常用闭包绑定 userId 用于本工具自己的 execute 过滤用户数据
   */
  buildTool(userId?: string): DynamicStructuredTool;

  /**
   * 工具执行入口（调用方：AiService 在 tool_calls 阶段拿到工具名==this.toolName 时调用）
   * @param args  Zod schema 解析后的入参（和 buildTool schema 一致）
   * @param userId 可选，和 buildTool 的 userId 含义相同，供 execute 再校验/使用
   * @returns 纯 JSON 字符串（ToolMessage.content，直接喂给模型）
   */
  execute(args: TArgs, userId?: string): Promise<string>;
}
