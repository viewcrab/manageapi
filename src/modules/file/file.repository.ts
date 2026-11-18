// file.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, And, Not, DeepPartial } from 'typeorm';
import { FileTemp } from '@app/entities/file-temp.entity';
import { FileRecord } from './entities/file-record.entity';
import { FileAccessToken } from './entities/file-access-token.entity';
import { QueryFileDto, QueryTempFileDto } from './file.dto';
import { getTimeInt } from '@app/utils';

/**
 * 文件仓储层：封装 FileTemp / FileRecord / FileAccessToken 的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class FileRepository {
  constructor(
    @InjectRepository(FileTemp)
    private readonly tempRepo: Repository<FileTemp>,
    @InjectRepository(FileRecord)
    private readonly recordRepo: Repository<FileRecord>,
    @InjectRepository(FileAccessToken)
    private readonly tokenRepo: Repository<FileAccessToken>,
  ) {}

  // ============================ 临时文件 ============================

  createTemp(partial: DeepPartial<FileTemp>): FileTemp {
    return this.tempRepo.create(partial);
  }

  saveTemp(temp: FileTemp): Promise<FileTemp> {
    return this.tempRepo.save(temp);
  }

  findTempById(id: string): Promise<FileTemp | null> {
    return this.tempRepo.findOneBy({ id });
  }

  deleteTemp(id: string) {
    return this.tempRepo.delete({ id });
  }

  /** 临时文件分页：默认只返回未过期 */
  async findTempList(
    query: QueryTempFileDto,
  ): Promise<{ list: FileTemp[]; total: number }> {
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
    return { list, total };
  }

  /** 过期临时文件（定时清理用） */
  findExpiredTemps(now: number): Promise<FileTemp[]> {
    return this.tempRepo
      .createQueryBuilder('t')
      .where('t.expireAt < :now', { now })
      .getMany();
  }

  /** 临时文件实际访问：accessCount 原子 +1（SQL 自增防并发丢失），并刷新最后访问时间 */
  async incrementTempAccess(id: string, now: number) {
    await this.tempRepo.increment({ id }, 'accessCount', 1);
    await this.tempRepo.update({ id }, { updateTime: now });
  }

  // ============================ 永久文件 ============================

  createRecord(partial: DeepPartial<FileRecord>): FileRecord {
    return this.recordRepo.create(partial);
  }

  saveRecord(record: FileRecord): Promise<FileRecord> {
    return this.recordRepo.save(record);
  }

  findRecordById(id: string): Promise<FileRecord | null> {
    return this.recordRepo.findOneBy({ id });
  }

  deleteRecord(id: string) {
    return this.recordRepo.delete({ id });
  }

  /** 永久文件实际访问：accessCount 原子 +1（SQL 自增防并发丢失），并刷新最后访问时间 */
  async incrementRecordAccess(id: string, now: number) {
    await this.recordRepo.increment({ id }, 'accessCount', 1);
    await this.recordRepo.update({ id }, { updateTime: now });
  }

  /**
   * 永久文件分页
   * @param userId 传入时只返回该用户上传的文件（「我的文件」；NULL 历史数据不命中）
   */
  async findList(
    query: QueryFileDto,
    userId?: string,
  ): Promise<{ list: FileRecord[]; total: number }> {
    const { page = 1, pageSize = 10, originalName, mimeType } = query;
    const qb = this.recordRepo.createQueryBuilder('f');
    if (userId) {
      qb.andWhere('f.userId = :userId', { userId });
    }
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
    return { list, total };
  }

  // ============================ 访问令牌 ============================

  createToken(partial: DeepPartial<FileAccessToken>): FileAccessToken {
    return this.tokenRepo.create(partial);
  }

  saveToken(token: FileAccessToken): Promise<FileAccessToken> {
    return this.tokenRepo.save(token);
  }

  findTokenById(id: string): Promise<FileAccessToken | null> {
    return this.tokenRepo.findOneBy({ id });
  }

  /** 删除过期访问令牌（仅删记录，令牌无物理文件；永久令牌 expireAt=0 不删） */
  deleteExpiredTokens(now: number) {
    return this.tokenRepo.delete({
      expireAt: And(Not(0), LessThan(now)),
    });
  }
}
