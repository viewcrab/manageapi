import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AiService } from './ai.service';
import { ChatDto } from './ai.dto';

/**
 * AI 对话接口
 * 响应为纯文本流（配合前端 AI SDK v4 的 TextStreamChatTransport）
 * 用 @Res() res 直接写响应，绕过全局 WrapResponseInterceptor（流式不能被 {data,code,message} 包装）
 *
 * 请求 body 为 AI SDK v4 UIMessage 格式：{ messages: [{ id, role, parts: [{type:'text',text}] }] }
 * 支持工具调用：AI 可调用 queryBillingStats 查询账单统计并在回复中输出 <<<chart>>> 标记
 */
@ApiTags('AI 助手')
@ApiBearerAuth()
@Controller('/api/ai')
@UseGuards(AuthGuard('jwt'))
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly aiService: AiService) {}

  @Post('/chat')
  @ApiOperation({ summary: 'AI 对话（纯文本流式 + 关键字路由 + 工具调用）' })
  async chat(@Body() body: ChatDto, @Req() req: Request, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const messages = body.messages || [];
    if (messages.length === 0) {
      res.write('消息不能为空');
      return res.end();
    }

    // 从 JWT 鉴权后的 req.user 取 userId（账单按当前用户过滤）
    const userId: string | undefined = (req.user as any)?.id;

    try {
      await this.aiService.streamChatAuto(messages, (token) => {
        res.write(token);
      }, userId);
    } catch (err: any) {
      this.logger.error('AI stream error: %s', err?.message);
      // 错误以纯文本追加，前端会作为 assistant 消息内容显示
      res.write(`\n[AI 服务异常: ${err?.message || '未知错误'}]`);
    } finally {
      res.end();
    }
  }
}
