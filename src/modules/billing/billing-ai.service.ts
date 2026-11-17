/**
 * 记账识别服务 —— 把「一张图 / 一段录音」变成「记一笔」表单字段。
 *
 * 【现在只做代理】识别与「文字 → 账单字段」的解析都在 aiapi：
 *   图片 → POST aiapi /api/bill/parse-image（aiapi 侧走 DeepSeek 看图）
 *   录音 → POST aiapi /api/bill/parse-voice（aiapi 侧走腾讯云 ASR + DeepSeek 抽字段）
 * 分类表由本服务查好随请求带过去 —— aiapi 不碰 MySQL 的分类表。
 *
 * 【为什么留着这一层代理】weiapp 的微应用是 zip 分发（由 Flutter 宿主解压到
 * WebView 里跑），路径与 BillAiParseVo 的字段已经被已发布的包写死了。
 * 让前端直接改调 aiapi 就得重新打包 + 全员重装，值不当。
 *
 * 识别**不落库**：账单是用户点保存才建的（BillingService.create），
 * 这里既不存原图也不存录音 —— 用户的票据照片没必要留在服务器上。
 */
import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BillingCategoryRepository } from './billing-category.repository';
import type { BillAiParseVo } from './billing-ai.vo';

/**
 * aiapi 的响应形状（只声明本服务真正会读的字段）。
 * 故意不 import aiapi 那边的模型：两边是 HTTP 契约，不是一个进程里的类型，
 * 共享类型会让人误以为改一边就能自动同步。
 */
interface AiBillResponse {
  amount?: number;
  type?: string;
  billingTime?: number;
  categoryId?: string | null;
  categoryName?: string | null;
  desc?: string;
  confidence?: string;
  warnings?: unknown;
  rawText?: string;
  /** 规则的还是 LLM 兜底的结果 —— 只写日志，**绝不透传**（weiapp 契约里没这个字段） */
  engine?: string;
}

/** 转发超时：必须小于 weiapp 的 60s，好让前端收到「一句人话」而不是通用上传失败 */
const AI_TIMEOUT_MS = 45_000;

@Injectable()
export class BillingAiService {
  private readonly logger = new Logger(BillingAiService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly categoryRepository: BillingCategoryRepository,
  ) {}

  /** 账单图片 → 预填字段 */
  async parseImage(
    file: Express.Multer.File,
    userId: string,
  ): Promise<BillAiParseVo> {
    return this.proxy('parse-image', file, userId, 'ocr');
  }

  /** 记账语音 → 预填字段 */
  async parseVoice(
    file: Express.Multer.File,
    userId: string,
  ): Promise<BillAiParseVo> {
    return this.proxy('parse-voice', file, userId, 'asr');
  }

  /** 转发到 aiapi 并做响应白名单映射（图片与语音共用） */
  private async proxy(
    route: 'parse-image' | 'parse-voice',
    file: Express.Multer.File,
    userId: string,
    source: 'ocr' | 'asr',
  ): Promise<BillAiParseVo> {
    const base = this.config.get<string>('AI_API_URL', 'http://localhost:8000');
    const internalKey = this.config.get<string>('AI_INTERNAL_KEY', '');
    const categories = await this.loadCategories(userId);

    const form = new FormData();
    // 三参形式：保住原始文件名（aiapi 靠后缀兜底判音频格式，丢了扩展名就判不出来）
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );
    form.append('categories', JSON.stringify(categories));
    // 用本机的「现在」：相对日期（今天/昨天）与保留时分秒都基于它，
    // 免得 aiapi 部署在 UTC 容器里把 21:30 的账单算到前一天
    form.append('now', String(Math.floor(Date.now() / 1000)));

    let resp: Response;
    try {
      resp = await fetch(`${base}/aiapi/bill/${route}`, {
        method: 'POST',
        headers: {
          // ⚠️ 绝不手写 Content-Type：undici 的 FormData 会自己带 boundary，
          // 覆盖掉就成了「没有 boundary 的 body」，aiapi 那边直接解析失败
          'X-User-Id': userId,
          'X-Ai-Internal-Key': internalKey,
        },
        body: form,
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      });
    } catch (err: any) {
      // 连不上 / 超时（aiapi 没起来、正在重启、识别卡住）
      this.logger.warn(`aiapi ${route} 请求失败: ${err?.name ?? err?.message}`);
      throw new ServiceUnavailableException('识别服务暂时不可用，请稍后重试');
    }

    if (!resp.ok) throw await this.toHttpException(route, resp);

    let data: AiBillResponse;
    try {
      data = (await resp.json()) as AiBillResponse;
    } catch {
      // 上游不是 JSON（比如中间被网关/代理截了）
      this.logger.warn(`aiapi ${route} 返回的不是 JSON（HTTP ${resp.status}）`);
      throw new BadGatewayException('识别服务暂时不可用，请稍后重试');
    }

    return this.toVo(data, source, userId);
  }

  /**
   * 上游错误 → 本服务的 HTTP 异常。
   *
   * ⚠️ 401 必须映射成 503：那意味着两边的 AI_INTERNAL_KEY 不一致（运维配置错），
   * 而 weiapp 的 axios 拦截器把 401 当「登录失效」——透传会把已登录用户踢出去。
   */
  private async toHttpException(
    route: string,
    resp: Response,
  ): Promise<HttpException> {
    const detail = await this.readDetail(resp);
    this.logger.warn(
      `aiapi ${route} 响应 ${resp.status}${detail ? `: ${detail}` : ''}`,
    );

    if (resp.status === 401) {
      // 两边的 AI_INTERNAL_KEY 不一致。detail（「内部密钥无效」）是给运维看的，
      // 已经在上面打进日志了；给用户只能是一句「暂时不可用」——他改不了这个配置。
      return new ServiceUnavailableException('识别服务暂时不可用，请稍后重试');
    }
    if (resp.status === 503) {
      return new ServiceUnavailableException(
        detail ?? '识别服务暂时不可用，请稍后重试',
      );
    }
    if (resp.status === 429) {
      return new HttpException(
        detail ?? '请求过于频繁，请稍后再试',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (resp.status === 400) {
      // 这几句是给用户看的（「图片里没识别到文字…」「没听清…」），原样透传
      return new BadRequestException(detail ?? '识别失败，请重试');
    }
    if (resp.status === 502) {
      return new BadGatewayException(
        detail ?? '识别服务暂时不可用，请稍后重试',
      );
    }
    return new BadGatewayException('识别服务暂时不可用，请稍后重试');
  }

  /** 取 aiapi 的 detail。只认字符串：FastAPI 的 422 是对象数组，不能塞进 message */
  private async readDetail(resp: Response): Promise<string | undefined> {
    try {
      const body: any = await resp.json();
      return typeof body?.detail === 'string' ? body.detail : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * 白名单映射：逐字段拷贝，**不用展开符**。
   * 一举三得：amount 的「缺省即省略」语义保住（前端据此保留用户已输入的值）、
   * aiapi 的额外字段（engine 等）永远漏不进 weiapp 的契约、source 不会被上游带偏。
   */
  private toVo(
    data: AiBillResponse,
    source: 'ocr' | 'asr',
    userId: string,
  ): BillAiParseVo {
    const vo: BillAiParseVo = {
      type: data.type === 'INPUT' ? 'INPUT' : 'OUTPUT',
      billingTime:
        typeof data.billingTime === 'number' &&
        Number.isFinite(data.billingTime)
          ? data.billingTime
          : Math.floor(Date.now() / 1000),
      categoryId: typeof data.categoryId === 'string' ? data.categoryId : null,
      categoryName:
        typeof data.categoryName === 'string' ? data.categoryName : null,
      desc: typeof data.desc === 'string' ? data.desc : '',
      source,
      confidence: data.confidence === 'high' ? 'high' : 'low',
      warnings: Array.isArray(data.warnings)
        ? data.warnings.filter((w): w is string => typeof w === 'string')
        : [],
      rawText: typeof data.rawText === 'string' ? data.rawText : '',
    };
    // 金额只有确实是有限数字才带上；没识别到时 aiapi 根本不返回这个键
    if (typeof data.amount === 'number' && Number.isFinite(data.amount)) {
      vo.amount = data.amount;
    }

    this.logger.debug(
      `[BILL-AI] source=${source} user=${userId} amount=${vo.amount ?? '-'} ` +
        `category=${vo.categoryName ?? '-'} confidence=${vo.confidence} engine=${data.engine ?? '-'}`,
    );
    return vo;
  }

  /**
   * 用户可用的分类（系统公共 ∪ 本人私有）。
   * 顺序即优先级：同名的公共分类排在私有前面，aiapi 匹配时会取到先出现的那个
   * （同名即同义，取哪个都不算猜错）。
   */
  private async loadCategories(
    userId: string,
  ): Promise<Array<{ id: string; name: string }>> {
    const [system, mine] = await Promise.all([
      this.categoryRepository.findSystemEnabled(),
      this.categoryRepository.findUserEnabled(userId),
    ]);
    return [...system, ...mine].map((c) => ({ id: c.id, name: c.name }));
  }
}
