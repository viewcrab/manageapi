import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';
import { AiService } from './ai.service';
import { ChatDto } from './ai.dto';

/**
 * AI 对话接口
 * 响应为纯文本流（配合前端 AI SDK v4 的 TextStreamChatTransport）
 * 用 @Res() res 直接写响应，绕过全局 WrapResponseInterceptor（流式不能被 {data,code,message} 包装）
 *
 * 请求 body 为 AI SDK v4 UIMessage 格式：{ messages: [{ id, role, parts: [{type:'text',text}] }] }
 */
@ApiTags('AI 助手')
@ApiBearerAuth()
@Controller('/api/ai')
@UseGuards(AuthGuard('jwt'))
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly aiService: AiService) {}

  @Post('/chat')
  @ApiOperation({ summary: 'AI 对话（纯文本流式）' })
  async chat(@Body() body: ChatDto, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const messages = body.messages || [];
    if (messages.length === 0) {
      res.write('消息不能为空');
      return res.end();
    }

    try {
      await this.aiService.streamChat(messages, (token) => {
        res.write(token);
      });
    } catch (err: any) {
      this.logger.error('AI stream error: %s', err?.message);
      // 错误以纯文本追加，前端会作为 assistant 消息内容显示
      res.write(`\n[AI 服务异常: ${err?.message || '未知错误'}]`);
    } finally {
      res.end();
    }
  }
}
