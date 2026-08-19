// modules/billing/billing.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Billing } from './billing.entity';
import {
  CreateBillingDto,
  QueryBillingDto,
  UpdateBillingDto,
  BillingSummaryDto,
} from './billing.dto';
import { getTimeInt } from '@app/utils';
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';

export interface PlatformSummary {
  name: string;
  totalValue: number;
}

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @InjectRepository(Billing)
    private billingRepository: Repository<Billing>,
    private quickCodeCacheService: QuickCodeCacheService, // ✅ 使用缓存服务
  ) {}

  async create(dto: CreateBillingDto, userId: string): Promise<Billing> {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }
    const inOutType = (dto.type || 'OUTPUT').toUpperCase() as 'OUTPUT' | 'INPUT';
    const billing = this.billingRepository.create({
      ...dto,
      type: inOutType,
      userId,
      enabled: 'Y',
    });
    return this.billingRepository.save(billing);
  }

  async update(dto: UpdateBillingDto, userId: string): Promise<Billing> {
    const billing = await this.findOneById(dto.id, userId);
    if (billing.enabled !== 'Y') {
      throw new BadRequestException('无法修改已删除的账单');
    }
    Object.assign(billing, {
      ...dto,
      updateTime: getTimeInt(),
    });
    return this.billingRepository.save(billing);
  }

  async softRemove(id: string, userId: string): Promise<void> {
    const billing = await this.findOneById(id, userId);
    billing.enabled = 'N';
    await this.billingRepository.save(billing);
  }

  async findOneById(id: string, userId: string): Promise<Billing> {
    const billing = await this.billingRepository.findOneBy({
      id,
      userId,
      enabled: 'Y',
    });
    if (!billing) {
      throw new NotFoundException('账单不存在或已被删除');
    }
    return billing;
  }

  async findAll(query: QueryBillingDto) {
    const {
      userId,
      startTime,
      endTime,
      platform,
      billingType,
      address,
      page = 1,
      pageSize = 10,
      type,
    } = query;

    const qb = this.billingRepository
      .createQueryBuilder('billing')
      .where('billing.enabled = :enabled', { enabled: 'Y' });

    if (userId) {
      qb.andWhere('billing.userId = :userId', { userId });
    }
    if (type) {
      qb.andWhere('billing.type = :type', { type });
    }
    if (startTime) {
      qb.andWhere('billing.billingTime >= :startTime', { startTime });
    }
    if (endTime) {
      qb.andWhere('billing.billingTime <= :endTime', { endTime });
    }
    if (platform?.length) {
      qb.andWhere('billing.platform IN (:...platform)', { platform });
    }
    if (billingType?.length) {
      qb.andWhere('billing.billingType IN (:...billingType)', { billingType });
    }
    if (address) {
      qb.andWhere('billing.address LIKE :address', {
        address: `%${address}%`,
      });
    }

    const [items, total] = await qb
      .leftJoinAndSelect('billing.user', 'user')
      .select([
        'billing.id',
        'billing.value',
        'billing.platform',
        'billing.billingType',
        'billing.type',
        'billing.address',
        'billing.lng',
        'billing.lat',
        'billing.userId',
        'billing.billingTime',
        'billing.billingDesc',
        'billing.enabled',
        'billing.updateTime',
        'user.id',
        'user.userCode',
        'user.name',
        'user.nickname',
        'user.avatar',
      ])
      .orderBy('billing.billingTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // ============================================================
    // ✅ 优化：批量从缓存获取快码数据，减少数据库查询
    // ============================================================
    const platformCodeMap = await this.quickCodeCacheService.findByGroupValue('PLATFORM');
    const billingTypeCodeMap = await this.quickCodeCacheService.findByGroupValue('BILLING_TYPE');

    // 创建快码映射表
    const platformMap = new Map(
      platformCodeMap.map((code) => [code.value, code.label]),
    );
    const billingTypeMap = new Map(
      billingTypeCodeMap.map((code) => [code.value, code.label]),
    );

    // 格式化返回数据
    const formattedItems = items.map((item) => ({
      ...item,
      platformName: item.platform
        ? platformMap.get(item.platform) || item.platform
        : item.platform,
      billingTypeName: item.billingType
        ? billingTypeMap.get(item.billingType) || item.billingType
        : item.billingType,
      user: item.userId
        ? {
            id: item.userId,
            userCode: item.user?.userCode,
            name: item.user?.name,
            nickname: item.user?.nickname,
            avatar: item.user?.avatar,
          }
        : null,
    }));

    return {
      list: formattedItems,
      total,
      page,
      pageSize,
    };
  }

  async getSummaryByPlatform(
    query: BillingSummaryDto,
  ): Promise<PlatformSummary[]> {
    const { userId, startTime, endTime, type } = query;
    const inOutType = 'OUTPUT';

    let qb = this.billingRepository
      .createQueryBuilder('billing')
      .select(`billing.${type}`, `${type}`)
      .addSelect('SUM(billing.value)', 'totalValue')
      .where('billing.userId = :userId', { userId })
      .andWhere('billing.enabled = :enabled', { enabled: 'Y' })
      .andWhere('billing.type = :inOutType', { inOutType });

    if (startTime) {
      qb = qb.andWhere('billing.billingTime >= :startTime', { startTime });
    }
    if (endTime) {
      qb = qb.andWhere('billing.billingTime <= :endTime', { endTime });
    }

    qb.groupBy(`billing.${type}`);

    const rawResults = await qb.getRawMany();

    return rawResults.map((row) => ({
      name: row[type] as string,
      totalValue: parseFloat(row.totalValue) || 0,
    }));
  }
}