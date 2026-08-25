// app.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { App } from './entities/app.entity';
import { AppVersion } from './entities/app-version.entity';
import { QueryAppDto, QueryAppVersionDto } from './app.dto';

/**
 * 应用仓储层：封装 App / AppVersion 的数据访问（含批量版本查询）。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class AppRepository {
  constructor(
    @InjectRepository(App)
    private readonly appRepo: Repository<App>,
    @InjectRepository(AppVersion)
    private readonly versionRepo: Repository<AppVersion>,
  ) {}

  // ============================================================
  // 应用
  // ============================================================

  findByAppCode(appCode: string): Promise<App | null> {
    return this.appRepo.findOne({ where: { appCode } });
  }

  findById(id: string): Promise<App | null> {
    return this.appRepo.findOneBy({ id });
  }

  findEnabledById(id: string): Promise<App | null> {
    return this.appRepo.findOneBy({ id, enabled: 'Y' });
  }

  create(partial: DeepPartial<App>): App {
    return this.appRepo.create(partial);
  }

  save(app: App): Promise<App> {
    return this.appRepo.save(app);
  }

  /** 应用分页（enabled='Y'，名称/编码/类型过滤） */
  async findList(query: QueryAppDto): Promise<{ list: App[]; total: number }> {
    const { appName, appCode, appType, page = 1, pageSize = 10 } = query;
    const qb = this.appRepo
      .createQueryBuilder('app')
      .where('app.enabled = :enabled', { enabled: 'Y' });

    if (appName) {
      qb.andWhere('app.appName LIKE :appName', { appName: `%${appName}%` });
    }
    if (appCode) {
      qb.andWhere('app.appCode LIKE :appCode', { appCode: `%${appCode}%` });
    }
    if (appType) {
      qb.andWhere('app.appType = :appType', { appType });
    }

    const [list, total] = await qb
      .orderBy('app.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { list, total };
  }

  // ============================================================
  // 版本
  // ============================================================

  findVersionById(id: string): Promise<AppVersion | null> {
    return this.versionRepo.findOneBy({ id });
  }

  findVersionByAppAndVersion(
    appId: string,
    version: string,
  ): Promise<AppVersion | null> {
    return this.versionRepo.findOneBy({ appId, version });
  }

  findLatestVersion(appId: string): Promise<AppVersion | null> {
    return this.versionRepo.findOne({
      where: { appId, enabled: 'Y' },
      order: { createTime: 'DESC' },
    });
  }

  /** 批量查询多个应用的最新版本（createTime 降序取首条） */
  async findLatestVersionsByAppIds(appIds: string[]): Promise<AppVersion[]> {
    if (appIds.length === 0) return [];
    return this.versionRepo
      .createQueryBuilder('v')
      .where('v.appId IN (:...appIds)', { appIds })
      .andWhere('v.enabled = :enabled', { enabled: 'Y' })
      .orderBy('v.createTime', 'DESC')
      .getMany();
  }

  createVersion(partial: DeepPartial<AppVersion>): AppVersion {
    return this.versionRepo.create(partial);
  }

  saveVersion(version: AppVersion): Promise<AppVersion> {
    return this.versionRepo.save(version);
  }

  /** 版本分页（按应用 + enabled='Y'） */
  async findVersionList(
    query: QueryAppVersionDto,
  ): Promise<{ list: AppVersion[]; total: number }> {
    const { appId, page = 1, pageSize = 10 } = query;
    const qb = this.versionRepo
      .createQueryBuilder('v')
      .where('v.appId = :appId', { appId })
      .andWhere('v.enabled = :enabled', { enabled: 'Y' })
      .orderBy('v.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    return { list, total };
  }
}
