import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';
import {
  HumanMessage,
  AIMessage,
  SystemMessage,
} from '@langchain/core/messages';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content?: string;
  parts?: { type: string; text?: string }[];
}

/**
 * AI 服务：基于 langchain.js 的 ChatOpenAI 接入 DeepSeek（OpenAI 兼容协议）
 * 流式输出 token（纯文本），由 controller 直接写入响应
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private model: ChatOpenAI | null = null;

  constructor(private config: ConfigService) {}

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

  /**
   * 流式对话：逐 token 回调（纯文本）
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
      // chunk.content 可能是 string 或 ContentPart[]（多模态），统一转字符串
      const text =
        typeof chunk.content === 'string'
          ? chunk.content
          : Array.isArray(chunk.content)
            ? chunk.content
                .map((c: any) => (typeof c === 'string' ? c : c?.text || ''))
                .join('')
            : '';
      if (text) {
        onToken(text);
      }
    }
  }
}
