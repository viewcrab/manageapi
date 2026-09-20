/**
 * 腾讯云 OCR / ASR 封装 —— 钱多多「记一笔」的拍照识别与语音记账。
 *
 * 【为什么密钥在服务端】微应用前端会被构建成 zip、由 Flutter 宿主以 file:// 加载，
 * 打进包里的任何密钥都等于公开（前端所有 VITE_ 变量都是明文）。所以 SecretId/SecretKey
 * 只从这里经 ConfigService 读，前端永远只调自家 /api/billings/ai/*。
 *
 * 【没配密钥时不 fail-fast】不像 JWT_SECRET 那样在 app.module 的 validate 里卡启动：
 * 没开通腾讯云服务的机器也得能把服务跑起来，所以构造期只 warn 一条，真正被调用时
 * 才抛 503 —— 报错落在「用户点识别」这一刻，且文案是运维能直接照做的。
 *
 * 【错误一律包一层】腾讯云的错误码（AuthFailure.SignatureFailure、
 * FailedOperation.ImageDecodeFailed…）对使用者没有意义，换成可读文案，并且
 * 绝不回显 secretId / 原始响应体。
 */
import {
  BadGatewayException,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { nanoid } from 'nanoid';
import * as tencentcloudOcr from 'tencentcloud-sdk-nodejs-ocr';
import * as tencentcloudAsr from 'tencentcloud-sdk-nodejs-asr';
import {
  DEFAULT_ASR_ENGINE,
  DEFAULT_OCR_ACTION,
  DEFAULT_TENCENT_REGION,
  TENCENT_REQ_TIMEOUT,
  type AsrAudioFormat,
} from './tencent.constants';

type OcrClient = InstanceType<typeof tencentcloudOcr.ocr.v20181119.Client>;
type AsrClient = InstanceType<typeof tencentcloudAsr.asr.v20190614.Client>;

/**
 * OCR 可选 Action → SDK 方法。
 * 两个接口的请求/响应结构一致（都吃 ImageBase64、都返回 TextDetections），
 * 所以能用一张表把 .env 的 TENCENT_OCR_ACTION 变成真正的开关；
 * 换票据类结构化接口要另写映射，不在本轮范围。
 */
const OCR_METHODS: Record<
  string,
  (client: OcrClient, req: { ImageBase64: string }) => Promise<{
    TextDetections?: Array<{ DetectedText?: string }>;
  }>
> = {
  GeneralAccurateOCR: (client, req) => client.GeneralAccurateOCR(req),
  GeneralBasicOCR: (client, req) => client.GeneralBasicOCR(req),
};

@Injectable()
export class TencentService implements OnModuleInit {
  private readonly logger = new Logger(TencentService.name);

  private readonly region: string;
  private readonly ocrAction: string;
  private readonly asrEngine: string;

  /** 未配置密钥时保持 null；调用方拿到 503 而不是启动失败 */
  private ocrClient: OcrClient | null = null;
  private asrClient: AsrClient | null = null;

  constructor(private readonly config: ConfigService) {
    this.region = this.config.get<string>(
      'TENCENT_REGION',
      DEFAULT_TENCENT_REGION,
    );
    this.ocrAction = this.config.get<string>(
      'TENCENT_OCR_ACTION',
      DEFAULT_OCR_ACTION,
    );
    this.asrEngine = this.config.get<string>(
      'TENCENT_ASR_ENGINE',
      DEFAULT_ASR_ENGINE,
    );

    const secretId = this.config.get<string>('TENCENT_SECRET_ID', '');
    const secretKey = this.config.get<string>('TENCENT_SECRET_KEY', '');
    if (!secretId || !secretKey) return;

    const credential = { secretId, secretKey };
    // 同一个 profile 对象给两个 client 复用：都是只读配置
    const profile = {
      httpProfile: { reqTimeout: TENCENT_REQ_TIMEOUT },
      // as const 不能省：SDK 的类型是字面量联合，写成普通 string 会编译不过
      signMethod: 'TC3-HMAC-SHA256' as const,
    };
    this.ocrClient = new tencentcloudOcr.ocr.v20181119.Client({
      credential,
      region: this.region,
      profile,
    });
    this.asrClient = new tencentcloudAsr.asr.v20190614.Client({
      credential,
      region: this.region,
      profile,
    });
  }

  onModuleInit() {
    if (this.ocrClient && this.asrClient) {
      this.logger.log(
        `腾讯云识别已就绪 region=${this.region} ocr=${this.ocrAction} asr=${this.asrEngine}`,
      );
      return;
    }
    this.logger.warn(
      '未配置 TENCENT_SECRET_ID / TENCENT_SECRET_KEY —— 记一笔的拍照识别与语音记账会返回 503（其余功能不受影响）',
    );
  }

  /**
   * 图片 → 整页文本。
   * 通用文字识别返回的是带坐标的文本框数组，按顺序拼成多行文本，
   * 字段抽取交给上游的 bill-text-parser（本类只负责「图 → 字」）。
   */
  async recognizeText(image: Buffer): Promise<string> {
    const client = this.requireOcr();
    const req = { ImageBase64: image.toString('base64') };
    try {
      const method = OCR_METHODS[this.ocrAction] ?? OCR_METHODS.GeneralAccurateOCR;
      const resp = await method(client, req);
      const lines = (resp.TextDetections ?? [])
        .map((item) => (item.DetectedText ?? '').trim())
        .filter((line) => line.length > 0);
      return lines.join('\n');
    } catch (err) {
      throw this.wrapError(err, '图片识别');
    }
  }

  /**
   * 音频 → 文本（一句话识别，≤60 秒）。
   * DataLen 必须是 **base64 之前** 的字节数：SDK 用它做长度校验，传错会报参数错误。
   */
  async recognizeSpeech(
    audio: Buffer,
    format: AsrAudioFormat,
  ): Promise<string> {
    const client = this.requireAsr();
    try {
      const resp = await client.SentenceRecognition({
        // 0 = 默认项目；SDK 类型是 number（Int64），传字符串会编译不过
        ProjectId: 0,
        // 2 = 一句话识别（1 是实时流式，本场景用不到）
        SubServiceType: 2,
        EngSerViceType: this.asrEngine,
        // 1 = 直接传音频数据（0 是传 URL）
        SourceType: 1,
        VoiceFormat: format,
        UsrAudioKey: nanoid(20),
        Data: audio.toString('base64'),
        DataLen: audio.length,
      });
      return (resp.Result ?? '').trim();
    } catch (err) {
      throw this.wrapError(err, '语音识别');
    }
  }

  private requireOcr(): OcrClient {
    if (!this.ocrClient) throw this.missingCredential();
    return this.ocrClient;
  }

  private requireAsr(): AsrClient {
    if (!this.asrClient) throw this.missingCredential();
    return this.asrClient;
  }

  private missingCredential(): ServiceUnavailableException {
    return new ServiceUnavailableException(
      '识别服务未配置（缺少腾讯云密钥），请联系管理员',
    );
  }

  /**
   * 腾讯云 SDK 抛的 Error 带 code（AuthFailure.* /
   * FailedOperation.* / LimitExceeded / RequestLimitExceeded…），
   * 按类给出可读文案，并把原始 code 附在括号里方便对照控制台。
   */
  private wrapError(err: unknown, scene: string): BadGatewayException {
    const e = err as { code?: string; message?: string };
    const code = e?.code ?? '';
    this.logger.warn(`[TENCENT] ${scene}失败 code=${code} msg=${e?.message}`);

    if (code.startsWith('AuthFailure') || code.startsWith('Unauthorized')) {
      return new BadGatewayException(
        `${scene}服务鉴权失败（${code}），请检查腾讯云密钥配置`,
      );
    }
    if (code === 'RequestLimitExceeded' || code === 'LimitExceeded') {
      return new BadGatewayException(`${scene}请求过于频繁，请稍后重试`);
    }
    return new BadGatewayException(
      `${scene}暂时不可用${code ? `（${code}）` : ''}，请稍后重试`,
    );
  }
}
