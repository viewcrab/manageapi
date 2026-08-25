// modules/billing/billing.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Billing } from './billing.entity';
import {
  CreateBillingDto,
  QueryBillingDto,
  UpdateBillingDto,
  BillingSummaryDto,
} from './billing.dto';
import { getTimeInt } from '@app/utils';
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';
import { BillingRepository } from './billing.repository';

export interface PlatformSummary {
  name: string;
  totalValue: number;
}

@Injectable()
export class BillingService {
  constructor(
    // ✅ Repository 模式：只依赖仓储层，快码富化仍保留在 Service
    private readonly billingRepository: BillingRepository,
    private readonly quickCodeCacheService: QuickCodeCacheService,
  ) {}

  async create(dto: CreateBillingDto, userId: string): Promise<Billing> {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }
    const inOutType = (dto.type || 'OUTPUT').toUpperCase() as
      | 'OUTPUT'
      | 'INPUT';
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
    const billing = await this.billingRepository.findById(id, userId);
    if (!billing) {
      throw new NotFoundException('账单不存在或已被删除');
    }
    return billing;
  }

  async findAll(query: QueryBillingDto) {
    const { page = 1, pageSize = 10 } = query;

    const { items, total } = await this.billingRepository.findList(query);

    // ============================================================
    // ✅ 优化：批量从缓存获取快码数据，减少数据库查询
    // ============================================================
    const platformCodeMap =
      await this.quickCodeCacheService.findByGroupValue('PLATFORM');
    const billingTypeCodeMap =
      await this.quickCodeCacheService.findByGroupValue('BILLING_TYPE');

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
    const { type } = query;

    const rawResults = await this.billingRepository.getSummaryByPlatform(query);

    return rawResults.map((row) => ({
      name: row[type],
      totalValue: parseFloat(row.totalValue) || 0,
    }));
  }
}
