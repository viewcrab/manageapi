/**
 * AI 代理控制器 —— 前端只访问 nestjs:3000，由本控制器鉴权后转发给 aiapi:8000。
 * 用 @Res() 直写，绕过全局 WrapResponseInterceptor（否则流式响应会被包一层 JSON）。
 */
import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import type { Response, Request } from 'express';
import { AiRateLimitGuard } from '@app/common/guards/ai-rate-limit.guard';
import { AiService } from './ai.service';
import { ChatDto } from './ai.dto';

@ApiTags('AI 助手')
@Controller('/api/ai')
@UseGuards(AuthGuard('jwt'), AiRateLimitGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('/chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'AI 流式对话（SSE 文本流）' })
  @ApiBody({ type: ChatDto, description: 'AI 对话消息列表（兼容 v4 parts / v3 content 格式）' })
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-cache, no-transform')
  async chat(
    @Req() req: Request,
    @Body() body: ChatDto,
    @Res() res: Response,
  ): Promise<void> {
    const { messages } = body;
    if (!messages || messages.length === 0) {
      res.write('消息不能为空');
      res.end();
      return;
    }

    const user = (req.user ?? {}) as {
      id?: string;
      userCode?: string;
      mobile?: string;
      token?: string;
    };

    res.flushHeaders?.();
    await this.aiService.streamChatAuto(messages, (token) => res.write(token), user);
    res.end();
  }
}
