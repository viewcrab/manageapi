import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
    // 按 appCode 查找（不区分 enabled 状态，包含已软删除的记录）
    const exists = await this.appRepo.findOne({
      where: { appCode: dto.appCode },
    });

    if (exists) {
      // 若已存在且处于启用状态，拒绝重复创建
      if (exists.enabled === 'Y') {
        throw new BadRequestException('应用编码已存在');
      }
      // 若已存在但被软删除（enabled=N），则恢复为可用并以当前提交的信息更新
      const now = getTimeInt();
      Object.assign(exists, {
        ...dto,
        enabled: 'Y',
        updateTime: now,
      });
      return this.appRepo.save(exists);
    }

    // 不存在则正常创建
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
    // 若改了 appCode，校验唯一
    if (dto.appCode && dto.appCode !== app.appCode) {
      const exists = await this.appRepo.findOneBy({ appCode: dto.appCode });
      if (exists && exists.id !== dto.id) {
        throw new BadRequestException('应用编码已被其他应用占用');
      }
    }
    Object.assign(app, { ...dto, updateTime: getTimeInt() });
    return this.appRepo.save(app);
  }

  /** 软删除：enabled=N */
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

    // 批量查每个应用的最新版本
    const latestVersions = await Promise.all(
      list.map((a) => this.findLatestVersion(a.id)),
    );
    const listWithLatest = list.map((a, idx) => ({
      ...a,
      latestVersion: latestVersions[idx],
    }));

    return { list: listWithLatest, total, page, pageSize };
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

  /** 获取某应用最新版本（按 createTime 降序取第一条） */
  private async findLatestVersion(appId: string): Promise<AppVersion | null> {
    return this.versionRepo.findOne({
      where: { appId, enabled: 'Y' },
      order: { createTime: 'DESC' },
    });
  }

  async createVersion(dto: CreateAppVersionDto) {
    // 校验应用存在
    const app = await this.appRepo.findOneBy({ id: dto.appId, enabled: 'Y' });
    if (!app) {
      throw new NotFoundException('应用不存在');
    }
    // 校验同一应用下 version 唯一
    const dup = await this.versionRepo.findOneBy({
      appId: dto.appId,
      version: dto.version,
    });
    if (dup) {
      throw new BadRequestException('该版本号已存在');
    }
    // packageFileId 与 accessUrl 至少填一个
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
    // 若改了 version，校验同应用下唯一
    if (dto.version && dto.version !== ver.version) {
      const dup = await this.versionRepo.findOneBy({
        appId: ver.appId,
        version: dto.version,
      });
      if (dup && dup.id !== dto.id) {
        throw new BadRequestException('该版本号已存在');
      }
    }
    // 若同时清空了包文件和 URL（两者都为空字符串或 undefined），校验
    const newPkg = dto.packageFileId !== undefined ? dto.packageFileId : ver.packageFileId;
    const newUrl = dto.accessUrl !== undefined ? dto.accessUrl : ver.accessUrl;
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
