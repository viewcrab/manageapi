/**
 * AI 代理控制器 —— 前端只访问 nestjs:3000，由本控制器鉴权后转发给 aiapi:8000。
 * 用 @Res() 直写，绕过全局 TransformInterceptor（否则流式响应会被包一层 JSON）。
 *
 * /chat 与 /billing 走同一条 aiapi 链路：
 * aiapi 的路由会命中 queryBillingStats 工具，统计逻辑全在 Python 侧；
 * 这里只负责鉴权、限流与转发，不复制任何统计代码。
 */
import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
  Logger
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import type { Response } from 'express';
import { AiRateLimitGuard } from '@app/common/guards/ai-rate-limit.guard';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import type { AuthUser } from '@app/common/decorators/current-user.decorator';
import { AiService } from './ai.service';
import { ChatDto } from './ai.dto';

@ApiTags('AI 助手')
@Controller('/api/ai')
@UseGuards(AiRateLimitGuard)
export class AiController {
  private readonly logger = new Logger(AiController.name)
  constructor(private readonly aiService: AiService) {}

  @Post('/chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'AI 流式对话（SSE 文本流）' })
  @ApiBody({
    type: ChatDto,
    description: 'AI 对话消息列表（兼容 v4 parts / v3 content 格式）',
  })
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-cache, no-transform')
  async chat(
    @Body() body: ChatDto,
    @Res() res: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    const { messages } = body;
    if (!messages || messages.length === 0) {
      res.write('消息不能为空');
      res.end();
      return;
    }
    res.flushHeaders?.();
    try {
        await this.aiService.streamChatAuto(
        messages,
        (token) => res.write(token),
        user,
        );
    } catch (err: any) {
        // 响应头已发出，不能再走过滤器。把错误写进流里，然后正常结束。
        this.logger.error('AI stream failed', err?.stack || err);
        if (!res.writableEnded) {
        res.write(`\n[AI 服务异常] ${err?.message || '请稍后重试'}`);
        }
    } finally {
        if (!res.writableEnded) {
        res.end();
        }
    }
  }

  /**
   * 账单统计（weiapp 的 AI 统计助手走这里）。
   * 与 /chat 完全相同，只是语义上专用于账单统计：aiapi 命中 queryBillingStats 工具，
   * 把 replyText（文字 + <<<chart>>> 图表标记）以纯文本流返回。
   */
  @Post('/billing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'AI 账单统计（SSE 文本流，aiapi 统计工具）' })
  @ApiBody({
    type: ChatDto,
    description: '账单统计对话消息列表（兼容 v4 parts / v3 content 格式）',
  })
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-cache, no-transform')
  billing(
    @Body() body: ChatDto,
    @Res() res: Response,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.chat(body, res, user);
  }
}
