import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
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
import { AppRepository } from './app.repository';

@Injectable()
export class AppService {
  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 AppRepository
    private readonly appRepository: AppRepository,
  ) {}

  // ============================ 应用基础信息 ============================

  async create(dto: CreateAppDto) {
    const exists = await this.appRepository.findByAppCode(dto.appCode);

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
      return this.appRepository.save(exists);
    }

    const now = getTimeInt();
    const app = this.appRepository.create({
      ...dto,
      enabled: 'Y',
      createTime: now,
      updateTime: now,
    });
    return this.appRepository.save(app);
  }

  async update(dto: UpdateAppDto) {
    const app = await this.appRepository.findById(dto.id);
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    if (dto.appCode && dto.appCode !== app.appCode) {
      const exists = await this.appRepository.findByAppCode(dto.appCode);
      if (exists && exists.id !== dto.id) {
        throw new BadRequestException('应用编码已被其他应用占用');
      }
    }
    Object.assign(app, { ...dto, updateTime: getTimeInt() });
    return this.appRepository.save(app);
  }

  async remove(id: string) {
    const app = await this.appRepository.findById(id);
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    app.enabled = 'N';
    app.updateTime = getTimeInt();
    return this.appRepository.save(app);
  }

  async findAll(query: QueryAppDto) {
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.appRepository.findList(query);

    // ✅ 批量附加最新版本（修复 N+1 查询）
    const listWithLatest = await this.batchAttachLatestVersions(list);

    return { list: listWithLatest, total, page, pageSize };
  }

  /**
   * ✅ 批量查询应用的最新版本（修复 N+1 问题）
   *
   * 原理：
   * 1. 收集所有应用 ID
   * 2. 一次性查询所有应用的所有版本（仓储层已按 createTime 降序）
   * 3. 在内存中建立 Map 映射（按 appId 取第一条 = 最新版本）
   * 4. 将最新版本附加到每个应用上
   */
  private async batchAttachLatestVersions(
    apps: App[],
  ): Promise<(App & { latestVersion: AppVersion | null })[]> {
    if (apps.length === 0) {
      return [];
    }

    const appIds = apps.map((app) => app.id);
    const allVersions =
      await this.appRepository.findLatestVersionsByAppIds(appIds);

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

  async findOne(id: string) {
    const app = await this.appRepository.findEnabledById(id);
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    const latestVersion = await this.appRepository.findLatestVersion(id);
    return { ...app, latestVersion };
  }

  // ============================ 版本记录 ============================

  async createVersion(dto: CreateAppVersionDto) {
    const app = await this.appRepository.findEnabledById(dto.appId);
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    const dup = await this.appRepository.findVersionByAppAndVersion(
      dto.appId,
      dto.version,
    );
    if (dup) {
      throw new BadRequestException('该版本号已存在');
    }
    if (!dto.packageFileId && !dto.accessUrl) {
      throw new BadRequestException('包文件和访问 URL 至少填写一个');
    }
    const now = getTimeInt();
    const ver = this.appRepository.createVersion({
      ...dto,
      enabled: 'Y',
      createTime: now,
      updateTime: now,
    });
    return this.appRepository.saveVersion(ver);
  }

  async updateVersion(dto: UpdateAppVersionDto) {
    const ver = await this.appRepository.findVersionById(dto.id);
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    if (dto.version && dto.version !== ver.version) {
      const dup = await this.appRepository.findVersionByAppAndVersion(
        ver.appId,
        dto.version,
      );
      if (dup && dup.id !== dto.id) {
        throw new BadRequestException('该版本号已存在');
      }
    }
    const newPkg =
      dto.packageFileId !== undefined ? dto.packageFileId : ver.packageFileId;
    const newUrl = dto.accessUrl !== undefined ? dto.accessUrl : ver.accessUrl;
    if (!newPkg && !newUrl) {
      throw new BadRequestException('包文件和访问 URL 至少保留一个');
    }
    Object.assign(ver, { ...dto, updateTime: getTimeInt() });
    return this.appRepository.saveVersion(ver);
  }

  async removeVersion(id: string) {
    const ver = await this.appRepository.findVersionById(id);
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    ver.enabled = 'N';
    ver.updateTime = getTimeInt();
    return this.appRepository.saveVersion(ver);
  }

  async findVersions(query: QueryAppVersionDto) {
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.appRepository.findVersionList(query);
    return { list, total, page, pageSize };
  }

  async findVersionDetail(id: string) {
    const ver = await this.appRepository.findVersionById(id);
    if (!ver) {
      throw new NotFoundException('版本不存在');
    }
    return ver;
  }
}
