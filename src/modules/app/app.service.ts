import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { App } from './entities/app.entity';
import { AppVersion } from './entities/app-version.entity';
import { getTimeInt } from '@app/utils';
import {
  CreateAppDto,
  UpdateAppDto,
  QueryAppDto,
  CreateAppVersionDto,
  UpdateAppVersionDto,
  QueryAppVersionDto,
} from './app.dto';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(App)
    private readonly appRepo: Repository<App>,
    @InjectRepository(AppVersion)
    private readonly versionRepo: Repository<AppVersion>,
  ) {}

  // ============================ 应用基础信息 ============================

  async create(dto: CreateAppDto) {
    const exists = await this.appRepo.findOne({
      where: { appCode: dto.appCode },
    });

    if (exists) {
      if (exists.enabled === 'Y') {
        throw new BadRequestException('应用编码已存在');
      }
      const now = getTimeInt();
      Object.assign(exists, {
        ...dto,
        enabled: 'Y',
        updateTime: now,
      });
      return this.appRepo.save(exists);
    }

    const now = getTimeInt();
    const app = this.appRepo.create({
      ...dto,
      enabled: 'Y',
      createTime: now,
      updateTime: now,
    });
    return this.appRepo.save(app);
  }

  async update(dto: UpdateAppDto) {
    const app = await this.appRepo.findOneBy({ id: dto.id });
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    if (dto.appCode && dto.appCode !== app.appCode) {
      const exists = await this.appRepo.findOneBy({ appCode: dto.appCode });
      if (exists && exists.id !== dto.id) {
        throw new BadRequestException('应用编码已被其他应用占用');
      }
    }
    Object.assign(app, { ...dto, updateTime: getTimeInt() });
    return this.appRepo.save(app);
  }

  async remove(id: string) {
    const app = await this.appRepo.findOneBy({ id });
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    app.enabled = 'N';
    app.updateTime = getTimeInt();
    return this.appRepo.save(app);
  }

  async findAll(query: QueryAppDto) {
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

    // ============================================================
    // ✅ 修复 N+1 查询：批量查询所有应用的最新版本
    // ============================================================
    const listWithLatest = await this.batchAttachLatestVersions(list);

    return { list: listWithLatest, total, page, pageSize };
  }

  /**
   * ✅ 批量查询应用的最新版本（修复 N+1 问题）
   *
   * 原理：
   * 1. 收集所有应用 ID
   * 2. 一次性查询所有应用的所有版本
   * 3. 在内存中建立 Map 映射（按 appId 取 createTime 最大的版本）
   * 4. 将最新版本附加到每个应用上
   */
  private async batchAttachLatestVersions(
    apps: App[],
  ): Promise<(App & { latestVersion: AppVersion | null })[]> {
    if (apps.length === 0) {
      return [];
    }

    const appIds = apps.map((app) => app.id);

    // ✅ 方案一：使用 TypeORM QueryBuilder（推荐）
    // 一次性查出所有应用的所有版本（按 createTime 降序）
    const allVersions = await this.versionRepo
      .createQueryBuilder('v')
      .where('v.appId IN (:...appIds)', { appIds })
      .andWhere('v.enabled = :enabled', { enabled: 'Y' })
      .orderBy('v.createTime', 'DESC')
      .getMany();

    // 在内存中建立 Map：appId -> 最新版本（按 createTime 降序取第一条）
    const versionMap = new Map<string, AppVersion>();
    for (const version of allVersions) {
      if (!versionMap.has(version.appId)) {
        versionMap.set(version.appId, version);
      }
    }

    // 将最新版本附加到每个应用上
    return apps.map((app) => ({
      ...app,
      latestVersion: versionMap.get(app.id) || null,
    }));
  }

  /**
   * ✅ 方案一优化版：使用 DISTINCT ON 或 ROW_NUMBER（PostgreSQL）
   * 如果使用 PostgreSQL，可以这样优化：
   */
  private async batchAttachLatestVersionsPg(
    apps: App[],
  ): Promise<(App & { latestVersion: AppVersion | null })[]> {
    if (apps.length === 0) {
      return [];
    }

    const appIds = apps.map((app) => app.id);

    // PostgreSQL 使用 DISTINCT ON
    const latestVersions = await this.versionRepo
      .createQueryBuilder('v')
      .distinctOn(['v.appId'])
      .where('v.appId IN (:...appIds)', { appIds })
      .andWhere('v.enabled = :enabled', { enabled: 'Y' })
      .orderBy('v.appId', 'ASC')
      .addOrderBy('v.createTime', 'DESC')
      .getMany();

    const versionMap = new Map<string, AppVersion>();
    for (const version of latestVersions) {
      versionMap.set(version.appId, version);
    }

    return apps.map((app) => ({
      ...app,
      latestVersion: versionMap.get(app.id) || null,
    }));
  }


  async findOne(id: string) {
    const app = await this.appRepo.findOneBy({ id, enabled: 'Y' });
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    const latestVersion = await this.findLatestVersion(id);
    return { ...app, latestVersion };
  }

  // ============================ 版本记录 ============================

  private async findLatestVersion(appId: string): Promise<AppVersion | null> {
    return this.versionRepo.findOne({
      where: { appId, enabled: 'Y' },
      order: { createTime: 'DESC' },
    });
  }

  async createVersion(dto: CreateAppVersionDto) {
    const app = await this.appRepo.findOneBy({ id: dto.appId, enabled: 'Y' });
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    const dup = await this.versionRepo.findOneBy({
      appId: dto.appId,
      version: dto.version,
    });
    if (dup) {
      throw new BadRequestException('该版本号已存在');
    }
    if (!dto.packageFileId && !dto.accessUrl) {
      throw new BadRequestException('包文件和访问 URL 至少填写一个');
    }
    const now = getTimeInt();
    const ver = this.versionRepo.create({
      ...dto,
      enabled: 'Y',
      createTime: now,
      updateTime: now,
    });
    return this.versionRepo.save(ver);
  }

  async updateVersion(dto: UpdateAppVersionDto) {
    const ver = await this.versionRepo.findOneBy({ id: dto.id });
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    if (dto.version && dto.version !== ver.version) {
      const dup = await this.versionRepo.findOneBy({
        appId: ver.appId,
        version: dto.version,
      });
      if (dup && dup.id !== dto.id) {
        throw new BadRequestException('该版本号已存在');
      }
    }
    const newPkg =
      dto.packageFileId !== undefined ? dto.packageFileId : ver.packageFileId;
    const newUrl =
      dto.accessUrl !== undefined ? dto.accessUrl : ver.accessUrl;
    if (!newPkg && !newUrl) {
      throw new BadRequestException('包文件和访问 URL 至少保留一个');
    }
    Object.assign(ver, { ...dto, updateTime: getTimeInt() });
    return this.versionRepo.save(ver);
  }

  async removeVersion(id: string) {
    const ver = await this.versionRepo.findOneBy({ id });
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    ver.enabled = 'N';
    ver.updateTime = getTimeInt();
    return this.versionRepo.save(ver);
  }

  async findVersions(query: QueryAppVersionDto) {
    const { appId, page = 1, pageSize = 10 } = query;
    const qb = this.versionRepo
      .createQueryBuilder('v')
      .where('v.appId = :appId', { appId })
      .andWhere('v.enabled = :enabled', { enabled: 'Y' })
      .orderBy('v.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    return { list, total, page, pageSize };
  }

  async findVersionDetail(id: string) {
    const ver = await this.versionRepo.findOneBy({ id });
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    return ver;
  }
}