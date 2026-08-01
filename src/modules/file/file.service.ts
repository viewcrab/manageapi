import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import * as fs from 'fs';
import * as path from 'path';
import { nanoid } from 'nanoid';
import { FileTemp } from '@app/entities/file-temp.entity';
import { FileRecord } from './entities/file-record.entity';
import { getTimeInt } from '@app/utils';
import { ConfirmDto, QueryFileDto, QueryTempFileDto } from './file.dto';

/** 临时文件有效期（秒）：2 小时 */
const TEMP_EXPIRE_SECONDS = 2 * 60 * 60;
/** 50MB 上传大小限制 */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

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
    @InjectRepository(FileTemp)
    private readonly tempRepo: Repository<FileTemp>,
    @InjectRepository(FileRecord)
    private readonly recordRepo: Repository<FileRecord>,
  ) {}

  // ============================ 上传 ============================

  /**
   * 上传文件：所有上传都先入临时区 + 临时库
   * multer 已将文件保存到 uploads/temp/{date}/xxx.ext
   * @param file multer File 对象
   * @param permanentIntent 上传意图 Y/N
   */
  async upload(
    file: Express.Multer.File,
    permanentIntent: string = 'N',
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

    const now = getTimeInt();
    // file.path 是 multer 保存后的绝对路径，storagePath 存相对 uploads 的路径
    const relPath = path.relative(this.uploadsRoot, file.path).replace(/\\/g, '/');

    const temp = this.tempRepo.create({
      originalName: file.originalname,
      storageName: file.filename,
      storagePath: relPath,
      mimeType: file.mimetype,
      size: file.size,
      permanentIntent: permanentIntent === 'Y' ? 'Y' : 'N',
      expireAt: now + TEMP_EXPIRE_SECONDS,
      createTime: now,
      updateTime: now,
    });
    const saved = await this.tempRepo.save(temp);

    return {
      tempId: saved.id,
      // 临时访问走接口，由后端校验过期，2 小时后返回 410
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
  async confirm(dto: ConfirmDto): Promise<{
    fileId: string;
    permanentUrl: string;
    accessCount: number;
  }> {
    const temp = await this.tempRepo.findOneBy({ id: dto.tempId });
    if (!temp) {
      throw new NotFoundException('临时文件不存在或已处理');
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
    const record = this.recordRepo.create({
      originalName: temp.originalName,
      storageName: newStorageName,
      storagePath: newRelPath,
      mimeType: temp.mimeType,
      size: temp.size,
      accessCount: 0,
      createTime: now,
      updateTime: now,
    });
    const saved = await this.recordRepo.save(record);

    // 删除临时记录
    await this.tempRepo.delete({ id: temp.id });

    return {
      fileId: saved.id,
      permanentUrl: `/static/${newRelPath}`,
      accessCount: saved.accessCount,
    };
  }

  // ============================ 生成访问地址 ============================

  /**
   * 生成永久文件访问地址：accessCount +1，updateTime 刷新
   */
  async access(id: string): Promise<{ url: string; accessCount: number }> {
    const record = await this.recordRepo.findOneBy({ id });
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    record.accessCount += 1;
    record.updateTime = getTimeInt();
    await this.recordRepo.save(record);
    return {
      url: `/static/${record.storagePath}`,
      accessCount: record.accessCount,
    };
  }

  // ============================ 列表查询 ============================

  /** 永久文件分页列表 */
  async findList(query: QueryFileDto) {
    const { page = 1, pageSize = 10, originalName, mimeType } = query;
    const qb = this.recordRepo.createQueryBuilder('f');
    if (originalName) {
      qb.andWhere('f.originalName LIKE :name', { name: `%${originalName}%` });
    }
    if (mimeType) {
      qb.andWhere('f.mimeType LIKE :mt', { mt: `%${mimeType}%` });
    }
    const [list, total] = await qb
      .orderBy('f.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list, total, page, pageSize };
  }

  /** 临时文件分页列表：默认只返回未过期 */
  async findTempList(query: QueryTempFileDto) {
    const {
      page = 1,
      pageSize = 10,
      originalName,
      mimeType,
      includeExpired = false,
    } = query;
    const qb = this.tempRepo.createQueryBuilder('t');
    if (!includeExpired) {
      qb.andWhere('t.expireAt > :now', { now: getTimeInt() });
    }
    if (originalName) {
      qb.andWhere('t.originalName LIKE :name', { name: `%${originalName}%` });
    }
    if (mimeType) {
      qb.andWhere('t.mimeType LIKE :mt', { mt: `%${mimeType}%` });
    }
    const [list, total] = await qb
      .orderBy('t.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list, total, page, pageSize };
  }

  // ============================ 详情 ============================

  async findOne(id: string): Promise<FileRecord> {
    const record = await this.recordRepo.findOneBy({ id });
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    return record;
  }

  async findOneTemp(tempId: string): Promise<FileTemp> {
    const temp = await this.tempRepo.findOneBy({ id: tempId });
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
    const temp = await this.tempRepo.findOneBy({ id: tempId });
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
    const record = await this.recordRepo.findOneBy({ id });
    if (!record) {
      throw new NotFoundException('文件不存在');
    }
    const abs = path.join(this.uploadsRoot, record.storagePath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    await this.recordRepo.delete({ id });
  }

  /** 删除临时文件：删记录 + 物理文件（手动删除） */
  async removeTemp(tempId: string): Promise<void> {
    const temp = await this.tempRepo.findOneBy({ id: tempId });
    if (!temp) {
      throw new NotFoundException('临时文件不存在');
    }
    const abs = path.join(this.uploadsRoot, temp.storagePath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    await this.tempRepo.delete({ id: tempId });
  }

  // ============================ 清理过期 ============================

  /**
   * 清理过期临时文件：删 expire_at < now 的记录 + 物理文件
   * 供定时任务和手动接口调用
   */
  async cleanupExpired(): Promise<{ cleaned: number }> {
    const now = getTimeInt();
    const expired = await this.tempRepo
      .createQueryBuilder('t')
      .where('t.expireAt < :now', { now })
      .getMany();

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
      await this.tempRepo.delete({ id: temp.id });
      cleaned++;
    }
    return { cleaned };
  }

  // ============================ 定时清理任务 ============================

  /**
   * 每小时整点扫描清理过期临时文件
   * @nestjs/schedule 的 @Cron 装饰器，需 ScheduleModule.forRoot() 已注册
   */
  @Cron('0 * * * *')
  handleCronCleanup() {
    this.logger.log('[Cron] 开始清理过期临时文件...');
    this.cleanupExpired()
      .then((res) =>
        this.logger.log(`[Cron] 清理完成，共清理 ${res.cleaned} 条`),
      )
      .catch((err) => this.logger.error('[Cron] 清理失败', err));
  }
}
