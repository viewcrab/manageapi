import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import * as fs from 'fs';
import * as path from 'path';
import { nanoid } from 'nanoid';
import { FileTemp } from '@app/entities/file-temp.entity';
import { FileRecord } from './entities/file-record.entity';
import { getTimeInt } from '@app/utils';
import {
  ConfirmDto,
  QueryFileDto,
  QueryTempFileDto,
  BatchAccessDto,
  CreateAddressDto,
} from './file.dto';
import { FileRepository } from './file.repository';

/** 临时文件有效期（秒）：2 小时 */
const TEMP_EXPIRE_SECONDS = 2 * 60 * 60;
/** 临时图片有效期（秒）：1 小时 */
const TEMP_IMAGE_EXPIRE_SECONDS = 60 * 60;
/** 地址体系：临时地址时效（秒）：1 小时 */
const ADDR_TEMP_EXPIRE_SECONDS = 60 * 60;
/** 500MB 上传大小限制 */
export const MAX_FILE_SIZE = 500 * 1024 * 1024;

/**
 * 生成日期目录名 YYYYMMDD
 */
function getDateDir(ts: number = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

@Injectable()
export class FileService {
  private readonly logger = new Logger(FileService.name);
  /** uploads 根目录绝对路径（项目根/uploads） */
  private readonly uploadsRoot = path.join(process.cwd(), 'uploads');

  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 FileRepository
    private readonly fileRepository: FileRepository,
  ) {}

  // ============================ 上传 ============================

  /**
   * 上传文件：所有上传都先入临时区 + 临时库
   * multer 已将文件保存到 uploads/temp/{date}/xxx.ext
   * @param file multer File 对象
   * @param permanentIntent 上传意图 Y/N
   * @param userId 上传者 user.id（「我的文件」列表按此归集）
   */
  async upload(
    file: Express.Multer.File,
    permanentIntent: string = 'N',
    userId?: string,
  ): Promise<{
    tempId: string;
    tempUrl: string;
    expireAt: number;
    permanentIntent: string;
    originalName: string;
    size: number;
    mimeType: string;
  }> {
    if (!file) {
      throw new BadRequestException('文件不能为空');
    }
    return this.saveTempFile(
      file,
      TEMP_EXPIRE_SECONDS,
      permanentIntent === 'Y' ? 'Y' : 'N',
      userId,
    );
  }

  /**
   * 上传临时图片：入临时区 + 临时库，但时效只有 1 小时
   * 返回免登录临时地址 /api/file/temp-access/:tempId（@Public，过期返回 410）
   * @param file multer File 对象（controller 已用 fileFilter 限定 image/*）
   * @param userId 上传者 user.id
   */
  async uploadTempImage(
    file: Express.Multer.File,
    userId?: string,
  ): Promise<{
    tempId: string;
    tempUrl: string;
    expireAt: number;
    permanentIntent: string;
    originalName: string;
    size: number;
    mimeType: string;
  }> {
    if (!file) {
      throw new BadRequestException('文件不能为空');
    }
    return this.saveTempFile(file, TEMP_IMAGE_EXPIRE_SECONDS, 'N', userId);
  }

  /**
   * 落临时区公共逻辑：保存物理文件路径到 file_temp 并返回临时访问信息
   * @param expireSeconds 有效期秒数（普通文件 2h，临时图片 1h）
   * @param userId 上传者 user.id
   */
  private async saveTempFile(
    file: Express.Multer.File,
    expireSeconds: number,
    permanentIntent: string,
    userId?: string,
  ): Promise<{
    tempId: string;
    tempUrl: string;
    expireAt: number;
    permanentIntent: string;
    originalName: string;
    size: number;
    mimeType: string;
  }> {
    const now = getTimeInt();
    // multer(busboy) 默认用 latin1 解码 multipart 文件名，浏览器实际发送的是 UTF-8 字节，
    // 直接用 file.originalname 会导致中文文件名乱码，需将 latin1 串转回 UTF-8 还原
    const originalName = Buffer.from(file.originalname, 'latin1').toString(
      'utf8',
    );
    // file.path 是 multer 保存后的绝对路径，storagePath 存相对 uploads 的路径
    const relPath = path
      .relative(this.uploadsRoot, file.path)
      .replace(/\\/g, '/');

    const temp = this.fileRepository.createTemp({
      originalName,
      storageName: file.filename,
      storagePath: relPath,
      mimeType: file.mimetype,
      size: file.size,
      permanentIntent,
      userId: userId || null,
      expireAt: now + expireSeconds,
      createTime: now,
      updateTime: now,
    });
    const saved = await this.fileRepository.saveTemp(temp);

    return {
      tempId: saved.id,
      // 临时访问走接口，由后端校验过期，过期后返回 410
      tempUrl: `/api/file/temp-access/${saved.id}`,
      expireAt: saved.expireAt,
      permanentIntent: saved.permanentIntent,
      originalName: saved.originalName,
      size: saved.size,
      mimeType: saved.mimeType,
    };
  }

  // ============================ 转永久（确认入库）============================

  /**
   * 手动转永久：无论 permanentIntent 是 Y 还是 N 都允许调用
   * 移动物理文件到 permanent 区 + 创建 file_record + 删 file_temp
   */
  async confirm(
    dto: ConfirmDto,
    userId?: string,
  ): Promise<{
    fileId: string;
    permanentUrl: string;
    accessCount: number;
  }> {
    const temp = await this.fileRepository.findTempById(dto.tempId);
    if (!temp) {
      throw new NotFoundException('临时文件不存在或已处理');
    }
    // 只能确认自己上传的临时文件（历史数据 userId 为空，不做限制）
    if (temp.userId && userId && temp.userId !== userId) {
      throw new ForbiddenException('无权操作该临时文件');
    }

    const now = getTimeInt();
    const dateDir = getDateDir();
    const ext = path.extname(temp.storageName);
    const newStorageName = `${nanoid(16)}${ext}`;
    // 永久区相对路径：permanent/{date}/{nanoid}.ext
    const newRelPath = `permanent/${dateDir}/${newStorageName}`;
    const srcAbs = path.join(this.uploadsRoot, temp.storagePath);
    const destDir = path.join(this.uploadsRoot, 'permanent', dateDir);
    const destAbs = path.join(destDir, newStorageName);

    // 确保永久区目录存在
    fs.mkdirSync(destDir, { recursive: true });
    if (!fs.existsSync(srcAbs)) {
      throw new NotFoundException('临时物理文件不存在');
    }

    // 移动物理文件（同盘 rename，失败则 copy+delete）
    try {
      fs.renameSync(srcAbs, destAbs);
    } catch {
      fs.copyFileSync(srcAbs, destAbs);
      fs.unlinkSync(srcAbs);
    }

    // 创建永久记录
    const record = this.fileRepository.createRecord({
      originalName: temp.originalName,
      storageName: newStorageName,
      storagePath: newRelPath,
      mimeType: temp.mimeType,
      size: temp.size,
      userId: temp.userId ?? userId ?? null,
      accessCount: 0,
      createTime: now,
      updateTime: now,
    });
    const saved = await this.fileRepository.saveRecord(record);

    // 删除临时记录
    await this.fileRepository.deleteTemp(temp.id);

    return {
      fileId: saved.id,
      // 不暴露 /static/ 真实路径，返回 perm-stream 稳定接口地址
      permanentUrl: `/api/file/perm-stream/${saved.id}`,
      accessCount: saved.accessCount,
    };
  }

  // ============================ 生成访问地址（永久文件）============================

  /**
   * 生成「2 小时有效的临时访问地址」：仅创建令牌，不计访问数
   * 不返回 /static/ 真实路径，而是创建一条 FileAccessToken 令牌，
   * 返回 /api/file/temp-stream/:tokenId，由公开流接口校验过期后回源。
   * 访问计数在「文件真正被访问」时 +1（见 incrementAccess）。
   */
  async access(id: string): Promise<{
    url: string;
    accessCount: number;
    expireAt: number;
  }> {
    const record = await this.fileRepository.findRecordById(id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const now = getTimeInt();
    const expireAt = now + TEMP_EXPIRE_SECONDS;

    // 创建临时访问令牌
    const token = this.fileRepository.createToken({
      fileId: record.id,
      expireAt,
      createTime: now,
    });
    await this.fileRepository.saveToken(token);

    return {
      url: `/api/file/temp-stream/${token.id}`,
      accessCount: record.accessCount,
      expireAt,
    };
  }

  /**
   * 生成「永久访问地址」（无时限）：仅返回稳定接口，不计访问数
   * 同样不返回 /static/ 真实路径，而是返回 /api/file/perm-stream/:id 稳定接口，
   * 该接口按 fileId 查询后流式返回，不暴露物理存储结构。
   * 访问计数在「文件真正被访问」时 +1（见 incrementAccess）。
   */
  async accessPermanent(id: string): Promise<{
    url: string;
    accessCount: number;
  }> {
    const record = await this.fileRepository.findRecordById(id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    return {
      url: `/api/file/perm-stream/${record.id}`,
      accessCount: record.accessCount,
    };
  }

  /**
   * 文件被实际访问时计数：accessCount +1，updateTime 刷新为当前时间
   * 由流接口（temp-stream / perm-stream）在校验通过、即将发送文件前调用
   */
  async incrementAccess(id: string): Promise<void> {
    await this.fileRepository.incrementRecordAccess(id, getTimeInt());
  }

  /**
   * 临时文件被实际访问时计数：accessCount +1，updateTime 刷新为当前时间
   * 由流接口（temp-access）在校验通过、即将发送文件前调用
   */
  async incrementTempAccess(id: string): Promise<void> {
    await this.fileRepository.incrementTempAccess(id, getTimeInt());
  }

  /**
   * 批量生成访问地址：复用 access / accessPermanent，逐条处理，单条失败不影响其他
   * @param dto.ids 文件 id 列表
   * @param dto.type temp=2小时临时地址，permanent=永久地址
   * @returns 每条结果（成功带 url，失败带 error）
   */
  async accessBatch(dto: BatchAccessDto): Promise<{
    type: 'temp' | 'permanent';
    total: number;
    success: number;
    failed: number;
    results: Array<
      | {
          id: string;
          success: true;
          url: string;
          accessCount: number;
          expireAt?: number;
        }
      | { id: string; success: false; error: string }
    >;
  }> {
    const { ids, type } = dto;
    const results: Array<any> = [];
    let success = 0;
    let failed = 0;

    for (const id of ids) {
      try {
        if (type === 'temp') {
          const r = await this.access(id);
          results.push({
            id,
            success: true as const,
            url: r.url,
            accessCount: r.accessCount,
            expireAt: r.expireAt,
          });
        } else {
          const r = await this.accessPermanent(id);
          results.push({
            id,
            success: true as const,
            url: r.url,
            accessCount: r.accessCount,
          });
        }
        success++;
      } catch (e: any) {
        results.push({
          id,
          success: false as const,
          error: e?.message || '生成失败',
        });
        failed++;
      }
    }

    return { type, total: ids.length, success, failed, results };
  }

  // ============================ 生成地址（4 种类型）============================

  /**
   * 生成地址（登录后调用）：为储存区文件创建一条 token 型地址
   * perm-anon 免登录永久 / perm-auth 登录永久 / temp-auth 1h登录 / temp-anon 1h免登
   * perm 类无时限（expireAt=0），temp 类 1 小时；auth 类访问需携带 JWT（?token= 或 Header）
   * 关键：访问接口只认登记过的 token，不认 file id —— 未生成的地址无法访问
   */
  async createAddress(dto: CreateAddressDto): Promise<{
    type: string;
    tokenId: string;
    url: string;
    expireAt: number;
  }> {
    const record = await this.fileRepository.findRecordById(dto.id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const now = getTimeInt();
    const isPerm = dto.type === 'perm-anon' || dto.type === 'perm-auth';
    const isAuth = dto.type === 'perm-auth' || dto.type === 'temp-auth';
    const expireAt = isPerm ? 0 : now + ADDR_TEMP_EXPIRE_SECONDS;

    const token = this.fileRepository.createToken({
      fileId: record.id,
      type: dto.type,
      expireAt,
      createTime: now,
    });
    const saved = await this.fileRepository.saveToken(token);

    return {
      type: saved.type as string,
      tokenId: saved.id,
      // 登录地址访问时需携带 JWT（?token= 或 Authorization 头）
      url: isAuth
        ? `/api/file/addr/auth/${saved.id}`
        : `/api/file/addr/public/${saved.id}`,
      expireAt: saved.expireAt,
    };
  }

  /**
   * 地址流访问：按 token 解析文件（未登记的 token / 类型不匹配 → 无效）
   * @param expectedAuth true=仅接受登录型地址；false=仅接受免登型地址
   */
  async getAddressFileForStream(
    tokenId: string,
    expectedAuth: boolean,
  ): Promise<{
    absPath: string;
    originalName: string;
    mimeType: string;
    expired: boolean;
    fileId: string;
  }> {
    const token = await this.fileRepository.findTokenById(tokenId);
    if (!token || !token.type) {
      throw new NotFoundException('地址不存在或无效');
    }
    const validTypes = ['perm-anon', 'perm-auth', 'temp-auth', 'temp-anon'];
    if (!validTypes.includes(token.type)) {
      throw new NotFoundException('地址不存在或无效');
    }
    const isAuth = token.type === 'perm-auth' || token.type === 'temp-auth';
    if (isAuth !== expectedAuth) {
      throw new NotFoundException('地址不存在或无效');
    }
    const record = await this.fileRepository.findRecordById(token.fileId);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const expired = token.expireAt !== 0 && token.expireAt <= getTimeInt();
    const absPath = path.join(this.uploadsRoot, record.storagePath);
    return {
      absPath,
      originalName: record.originalName,
      mimeType: this._resolveMimeType(
        record.originalName,
        record.storageName,
        record.mimeType,
      ),
      expired,
      fileId: record.id,
    };
  }

  /**
   * 临时令牌流访问：校验 token 是否过期，返回永久文件流所需信息
   * 过期 → expired=true（由 controller 抛 410 Gone）
   * 不存在 → 抛 NotFoundException
   * fileId 供流接口在发送文件前调用 incrementAccess 计数
   */
  async getAccessTokenFile(tokenId: string): Promise<{
    absPath: string;
    originalName: string;
    mimeType: string;
    expired: boolean;
    fileId: string;
  }> {
    const token = await this.fileRepository.findTokenById(tokenId);
    if (!token) {
      throw new NotFoundException('访问令牌不存在或已失效');
    }
    const record = await this.fileRepository.findRecordById(token.fileId);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const expired = token.expireAt <= getTimeInt();
    const absPath = path.join(this.uploadsRoot, record.storagePath);
    return {
      absPath,
      originalName: record.originalName,
      mimeType: record.mimeType,
      expired,
      fileId: record.id,
    };
  }

  /**
   * 永久地址流访问：按 fileId 直接返回文件流所需信息（无时限）
   * 不存在 → 抛 NotFoundException
   */
  async getPermanentFileForStream(id: string): Promise<{
    absPath: string;
    originalName: string;
    mimeType: string;
  }> {
    const record = await this.fileRepository.findRecordById(id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const absPath = path.join(this.uploadsRoot, record.storagePath);
    return {
      absPath,
      originalName: record.originalName,
      mimeType: this._resolveMimeType(
        record.originalName,
        record.storageName,
        record.mimeType,
      ),
    };
  }

  /**
   * 解析响应的 MIME-Type。multer(busboy) 对 m4a/aac/webm 有时会误判成
   * application/octet-stream，这里按扩展名兜底，保证 Android ExoPlayer 等
   * 依赖 Content-Type 识别容器格式的播放器能正常解码。
   */
  private _resolveMimeType(
    originalName: string,
    storageName: string,
    rawMimeType?: string | null,
  ): string {
    if (
      rawMimeType &&
      rawMimeType !== 'application/octet-stream' &&
      rawMimeType.length > 0
    ) {
      return rawMimeType;
    }
    const ext = path
      .extname(storageName || originalName || '')
      .toLowerCase()
      .replace(/^\./, '');
    switch (ext) {
      case 'm4a':
        return 'audio/mp4';
      case 'aac':
        return 'audio/aac';
      case 'mp3':
        return 'audio/mpeg';
      case 'wav':
        return 'audio/wav';
      case 'webm':
        return 'audio/webm';
      case 'ogg':
      case 'oga':
        return 'audio/ogg';
      case 'opus':
        return 'audio/opus';
      case 'mp4':
        return 'video/mp4';
      default:
        return rawMimeType && rawMimeType.length > 0
          ? rawMimeType
          : 'application/octet-stream';
    }
  }

  // ============================ 列表查询 ============================

  /** 永久文件分页列表 */
  /**
   * 永久文件分页列表
   * @param userId 传入时只返回该用户上传的文件（「我的文件」选择器用）
   */
  async findList(query: QueryFileDto, userId?: string) {
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.fileRepository.findList(query, userId);
    return { list, total, page, pageSize };
  }

  /** 临时文件分页列表：默认只返回未过期，每条附带免登录临时地址 tempUrl */
  async findTempList(query: QueryTempFileDto) {
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.fileRepository.findTempList(query);
    const items = list.map((t) => ({
      ...t,
      tempUrl: `/api/file/temp-access/${t.id}`,
    }));
    return { list: items, total, page, pageSize };
  }

  // ============================ 详情 ============================

  async findOne(id: string): Promise<FileRecord> {
    const record = await this.fileRepository.findRecordById(id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    return record;
  }

  async findOneTemp(tempId: string): Promise<FileTemp> {
    const temp = await this.fileRepository.findTempById(tempId);
    if (!temp) {
      throw new NotFoundException('临时文件不存在');
    }
    return temp;
  }

  // ============================ 临时文件流访问（2小时过期由后端校验）============================

  /**
   * 临时文件访问：校验未过期后返回绝对路径，由 controller 用 res.sendFile 返回流
   * 过期则标记 expired=true，由 controller 抛 410
   */
  async getTempFileForStream(tempId: string): Promise<{
    absPath: string;
    originalName: string;
    mimeType: string;
    expired: boolean;
  }> {
    const temp = await this.fileRepository.findTempById(tempId);
    if (!temp) {
      throw new NotFoundException('临时文件不存在');
    }
    const expired = temp.expireAt <= getTimeInt();
    const absPath = path.join(this.uploadsRoot, temp.storagePath);
    return {
      absPath,
      originalName: temp.originalName,
      mimeType: temp.mimeType,
      expired,
    };
  }

  // ============================ 删除 ============================

  /** 删除永久文件：删记录 + 物理文件 */
  async remove(id: string): Promise<void> {
    const record = await this.fileRepository.findRecordById(id);
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const abs = path.join(this.uploadsRoot, record.storagePath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    await this.fileRepository.deleteRecord(id);
  }

  /** 删除临时文件：删记录 + 物理文件（手动删除） */
  async removeTemp(tempId: string): Promise<void> {
    const temp = await this.fileRepository.findTempById(tempId);
    if (!temp) {
      throw new NotFoundException('临时文件不存在');
    }
    const abs = path.join(this.uploadsRoot, temp.storagePath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    await this.fileRepository.deleteTemp(tempId);
  }

  // ============================ 清理过期 ============================

  /**
   * 清理过期临时文件：删 expire_at < now 的记录 + 物理文件
   * 供定时任务和手动接口调用
   */
  async cleanupExpired(): Promise<{ cleaned: number }> {
    const now = getTimeInt();
    const expired = await this.fileRepository.findExpiredTemps(now);

    let cleaned = 0;
    for (const temp of expired) {
      const abs = path.join(this.uploadsRoot, temp.storagePath);
      if (fs.existsSync(abs)) {
        try {
          fs.unlinkSync(abs);
        } catch (e) {
          // 物理文件删除失败不阻塞，记录仍要清
          this.logger.error(`[FileCleanup] 删除物理文件失败: ${abs}`, e);
        }
      }
      await this.fileRepository.deleteTemp(temp.id);
      cleaned++;
    }
    return { cleaned };
  }

  /**
   * 清理过期的永久文件访问令牌：仅删记录（令牌无物理文件）
   * 与临时文件不同，这里绝不能删物理文件——物理文件在 permanent 区。
   */
  async cleanupExpiredTokens(): Promise<{ cleaned: number }> {
    const now = getTimeInt();
    const res = await this.fileRepository.deleteExpiredTokens(now);
    return { cleaned: res.affected || 0 };
  }

  // ============================ 定时清理任务 ============================

  /**
   * 每小时整点扫描清理：过期临时文件 + 过期访问令牌
   * @nestjs/schedule 的 @Cron 装饰器，需 ScheduleModule.forRoot() 已注册
   */
  @Cron('0 * * * *')
  handleCronCleanup() {
    this.logger.log('[Cron] 开始清理过期临时文件与访问令牌...');
    Promise.all([this.cleanupExpired(), this.cleanupExpiredTokens()])
      .then(([files, tokens]) =>
        this.logger.log(
          `[Cron] 清理完成：临时文件 ${files.cleaned} 条，访问令牌 ${tokens.cleaned} 条`,
        ),
      )
      .catch((err) => this.logger.error('[Cron] 清理失败', err));
  }
}
