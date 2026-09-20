/**
 * 记账识别服务 —— 把「一张图 / 一段录音」变成「记一笔」表单字段。
 *
 * 两条链路只有第一步不同：
 *   图片 → TencentService.recognizeText（OCR）→ parseBillText
 *   录音 → TencentService.recognizeSpeech（一句话识别）→ parseBillText
 * 解析器是纯函数（bill-text-parser.ts），要对账就单测它，这里只做 IO 编排。
 *
 * 识别**不落库**：账单是用户点保存才建的（BillingService.create），
 * 这里既不存原图也不存录音 —— 用户的票据照片没必要留在服务器上。
 */
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { TencentService } from '@modules/tencent/tencent.service';
import type { AsrAudioFormat } from '@modules/tencent/tencent.constants';
import { BillingCategoryRepository } from './billing-category.repository';
import { parseBillText, type BillCategoryRef } from './bill-text-parser';
import type { BillAiParseVo } from './billing-ai.vo';

/**
 * mime → 一句话识别支持的格式。
 * ⚠️ 没有 webm：Chrome / Android WebView 的 MediaRecorder 只产 webm/opus，
 * 而腾讯云不收这个容器 —— 前端必须自己编码 16k wav（见 weiapp 的 audio.ts），
 * 真收到 webm 就明确报错，不要静默失败。
 */
const MIME_FORMATS: Record<string, AsrAudioFormat> = {
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/vnd.wave': 'wav',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/amr': 'amr',
};

/** 后缀兜底（有些 WebView 上传时 mime 是 application/octet-stream） */
const EXT_FORMATS: Record<string, AsrAudioFormat> = {
  wav: 'wav',
  m4a: 'm4a',
  mp3: 'mp3',
  aac: 'aac',
  ogg: 'ogg',
  amr: 'amr',
  pcm: 'pcm',
};

@Injectable()
export class BillingAiService {
  private readonly logger = new Logger(BillingAiService.name);

  constructor(
    private readonly tencent: TencentService,
    private readonly categoryRepository: BillingCategoryRepository,
  ) {}

  /** 账单图片 → 预填字段 */
  async parseImage(image: Buffer, userId: string): Promise<BillAiParseVo> {
    const text = await this.tencent.recognizeText(image);
    if (!text.trim()) {
      throw new BadRequestException('图片里没识别到文字，换一张更清晰的图试试');
    }
    return this.toVo(text, userId, 'ocr');
  }

  /** 记账语音 → 预填字段 */
  async parseVoice(
    audio: Buffer,
    userId: string,
    meta: { mimetype?: string; originalname?: string },
  ): Promise<BillAiParseVo> {
    const format = this.detectFormat(meta);
    const text = await this.tencent.recognizeSpeech(audio, format);
    if (!text.trim()) {
      throw new BadRequestException('没听清，请靠近麦克风再说一次');
    }
    return this.toVo(text, userId, 'asr');
  }

  /**
   * 录音格式判定：先认 mime，再认后缀。
   * 判不出来（含 webm）直接 400，并告诉用户怎么办 —— 这类失败在真机上
   * 只表现为「按钮没反应」，必须有话可说。
   */
  private detectFormat(meta: {
    mimetype?: string;
    originalname?: string;
  }): AsrAudioFormat {
    const mime = (meta.mimetype ?? '').toLowerCase().split(';')[0].trim();
    if (mime === 'audio/webm' || mime === 'video/webm') {
      throw new BadRequestException(
        '当前环境录出的 webm 格式不被识别服务支持，请在 App 内使用语音记账',
      );
    }
    const byMime = MIME_FORMATS[mime];
    if (byMime) return byMime;

    const ext = (meta.originalname ?? '').split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'webm') {
      throw new BadRequestException(
        '当前环境录出的 webm 格式不被识别服务支持，请在 App 内使用语音记账',
      );
    }
    const byExt = EXT_FORMATS[ext];
    if (byExt) return byExt;

    throw new BadRequestException('不支持的音频格式，请上传 wav / m4a / mp3 录音');
  }

  /** 解析文本 → VO（图片与语音共用） */
  private async toVo(
    text: string,
    userId: string,
    source: 'ocr' | 'asr',
  ): Promise<BillAiParseVo> {
    const categories = await this.loadCategories(userId);
    const parsed = parseBillText(text, categories);

    this.logger.debug(
      `[BILL-AI] source=${source} user=${userId} amount=${parsed.amount ?? '-'} ` +
        `category=${parsed.categoryName ?? '-'} confidence=${parsed.confidence}`,
    );

    const vo: BillAiParseVo = {
      type: parsed.type,
      billingTime: parsed.billingTime,
      categoryId: parsed.categoryId,
      categoryName: parsed.categoryName,
      desc: parsed.desc,
      source,
      confidence: parsed.confidence,
      warnings: parsed.warnings,
      rawText: text,
    };
    // 金额没识别到就不带这个字段：前端据此保留用户已输入的值，而不是被 0 冲掉
    if (parsed.amount !== undefined) vo.amount = parsed.amount;
    return vo;
  }

  /**
   * 用户可用的分类（系统公共 ∪ 本人私有）。
   * 顺序即优先级：同名的公共分类排在私有前面，匹配时会取到先出现的那个
   * （同名即同义，取哪个都不算猜错）。
   */
  private async loadCategories(userId: string): Promise<BillCategoryRef[]> {
    const [system, mine] = await Promise.all([
      this.categoryRepository.findSystemEnabled(),
      this.categoryRepository.findUserEnabled(userId),
    ]);
    return [...system, ...mine].map((c) => ({ id: c.id, name: c.name }));
  }
}
