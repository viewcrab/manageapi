/**
 * 记账识别接口 —— 钱多多「记一笔」的拍照识别 / 语音记账。
 *
 * 前端（weiapp 微应用）只调这两个口；真正的识别在 aiapi
 * （拍照 = DeepSeek 看图，语音 = 腾讯云 ASR + DeepSeek 抽字段），
 * 本控制器只做「鉴权 + 上传限制 + 转发」，响应仍是原来的 BillAiParseVo。
 *
 * ⚠️ 故意不加 @RequirePermission：微应用用户是普通账号，加了会全员 403
 * （同 billing-category.controller 的约定）。鉴权靠全局 JwtAuthGuard，
 * 用户身份一律取 @CurrentUserId()，绝不信 body。
 *
 * 两个口都挂 AiRateLimitGuard：看图 / 语音识别都是按次计费的调用，刷量要花钱。
 * 文件全程走内存（memoryStorage），不落盘也不进 uploads/ —— 识别完即丢。
 */
import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiResponse,
} from '@nestjs/swagger';
import { AiRateLimitGuard } from '@app/common/guards/ai-rate-limit.guard';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import {
  ASR_AUDIO_MAX_BYTES,
  OCR_IMAGE_MAX_BYTES,
} from './billing-ai.constants';
import { BillingAiService } from './billing-ai.service';
import { BillAiParseVo } from './billing-ai.vo';

/** 只收图片 */
const imageFilter = (
  _req: unknown,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
): void => {
  if (!file.mimetype?.startsWith('image/')) {
    cb(new BadRequestException('仅支持上传图片文件'), false);
    return;
  }
  cb(null, true);
};

/** 只收音频（具体格式支持性在 service 里判，这里先挡掉明显不是音频的） */
const audioFilter = (
  _req: unknown,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
): void => {
  const mime = file.mimetype ?? '';
  if (mime.startsWith('audio/') || mime === 'video/webm') {
    cb(null, true);
    return;
  }
  cb(new BadRequestException('仅支持上传音频文件'), false);
};

/** 单文件字段：表单字段名固定为 file，与其他上传接口一致 */
const fileBody = {
  schema: {
    type: 'object',
    properties: { file: { type: 'string', format: 'binary' } },
    required: ['file'],
  },
};

@ApiTags('账单识别')
@ApiBearerAuth()
@Controller('/api/billings/ai')
@UseGuards(AiRateLimitGuard)
export class BillingAiController {
  constructor(private readonly billingAiService: BillingAiService) {}

  @Post('/parse-image')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '账单图片识别（DeepSeek 看图 → 记一笔字段）',
    description:
      '上传票据/支付截图，返回 {金额, 收支, 时间, 分类, 备注} 供前端预填，用户确认后才落库',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiResponse({ status: 200, description: '识别成功', type: BillAiParseVo })
  @ApiResponse({ status: 400, description: '图片为空、不是图片或格式不支持（仅 JPG/PNG/GIF/WebP）' })
  @ApiResponse({ status: 429, description: '请求过于频繁' })
  @ApiResponse({ status: 502, description: '识别服务暂时不可用' })
  @ApiResponse({ status: 503, description: '服务端未配置 DeepSeek 密钥（或已停用拍照识别）' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: OCR_IMAGE_MAX_BYTES },
      fileFilter: imageFilter,
    }),
  )
  parseImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: string,
  ): Promise<BillAiParseVo> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('请上传图片文件');
    }
    // 整个 file 往下传（service 要用 mimetype / originalname 组 multipart）
    return this.billingAiService.parseImage(file, userId);
  }

  @Post('/parse-voice')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '语音记账识别（ASR → 记一笔字段）',
    description:
      '上传 60 秒内的录音（wav / m4a / mp3），返回与图片识别同形状的字段',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiResponse({ status: 200, description: '识别成功', type: BillAiParseVo })
  @ApiResponse({ status: 400, description: '音频为空、格式不支持或没听清' })
  @ApiResponse({ status: 429, description: '请求过于频繁' })
  @ApiResponse({ status: 502, description: '识别服务暂时不可用' })
  @ApiResponse({ status: 503, description: '服务端未配置腾讯云密钥' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: ASR_AUDIO_MAX_BYTES },
      fileFilter: audioFilter,
    }),
  )
  parseVoice(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: string,
  ): Promise<BillAiParseVo> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('请上传音频文件');
    }
    return this.billingAiService.parseVoice(file, userId);
  }
}
