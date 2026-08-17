/**
 * AI 代理服务 —— 转发到 Python aiapi（端口 8000）。
 *
 * 【架构】nestjs 只做用户鉴权：JWT 验证通过后，查 user.enabled，
 * 把用户信息（id/code/mobile/enabled）+ 共享内部密钥以 X-User-* / X-Ai-Internal-Key 头
 * 转发给 aiapi；aiapi 只负责查询并按 enabled 判断。LLM/prompt/账单统计逻辑全在 Python。
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@app/entities/user.entity';
import { ChatDto } from './ai.dto';

/** JWT 鉴权后注入到 req.user 的形状（见 jwt.strategy.ts） */
interface ForwardedUser {
  id?: string;
  userCode?: string;
  mobile?: string;
  token?: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  /**
   * 代理流式对话：转发 UIMessage 数组到 aiapi，逐 chunk 回调 onToken。
   */
  async streamChatAuto(
    messages: ChatDto['messages'],
    onToken: (token: string) => void,
    user: ForwardedUser,
  ): Promise<void> {
    const base = this.config.get<string>('AI_API_URL', 'http://localhost:8000');
    const internalKey = this.config.get<string>('AI_INTERNAL_KEY', '');

    // 查 enabled（'Y'/'N'；查不到视为禁用，aiapi 会 403）
    let enabled = 'N';
    if (user.id) {
      try {
        const found = await this.userRepo.findOne({
          where: { id: user.id },
          select: ['enabled'],
        });
        if (found) enabled = found.enabled === 'Y' ? 'Y' : 'N';
      } catch (err: any) {
        this.logger.warn('query user enabled failed: %s', err?.message);
      }
    }

    const resp = await fetch(`${base}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-User-Id': String(user.id ?? ''),
        'X-User-Code': String(user.userCode ?? ''),
        'X-User-Mobile': String(user.mobile ?? ''),
        'X-User-Enabled': enabled,
        'X-Ai-Internal-Key': internalKey,
      },
      body: JSON.stringify({ messages }),
    });

    if (!resp.ok || !resp.body) {
      this.logger.warn('aiapi 响应 %s %s', resp.status, resp.statusText);
      // 优先透传 aiapi 的真实错误（如「用户已被禁用」「请求过于频繁」），否则给通用兜底
      let message = '[AI 服务暂时不可用，请稍后重试]';
      try {
        const text = await resp.text();
        if (text) {
          try {
            const j = JSON.parse(text);
            message = typeof j?.detail === 'string' ? j.detail : text;
          } catch {
            message = text;
          }
        }
      } catch {
        /* 读失败则用兜底 */
      }
      onToken(`\n${message}`);
      return;
    }

    const decoder = new TextDecoder();
    for await (const chunk of resp.body as any) {
      const text = decoder.decode(chunk, { stream: true });
      if (text) onToken(text);
    }
  }
}
