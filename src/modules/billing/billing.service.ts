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
import { BillingCategoryService } from './billing-category.service';
import { FamilyService } from '@app/modules/family/family.service';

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
    private readonly billingCategoryService: BillingCategoryService,
    // 家庭账本口径的唯一鉴权入口（见 findAll）
    private readonly familyService: FamilyService,
  ) {}

  async create(dto: CreateBillingDto, userId: string): Promise<Billing> {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }
    // 指向分类时校验可见性，避免把账单挂到别人的私有分类上
    if (dto.billingCategoryId) {
      await this.billingCategoryService.assertUsable(
        dto.billingCategoryId,
        userId,
      );
    }
    const inOutType = (dto.type || 'OUTPUT').toUpperCase() as
      | 'OUTPUT'
      | 'INPUT';
    const billing = this.billingRepository.create({
      ...dto,
      type: inOutType,
      userId,
      enabled: 'Y',
      // platform / billingType 是 NOT NULL 无默认值，缺省会在 MySQL 严格模式下报错
      platform: dto.platform ?? '',
      billingType: dto.billingType ?? '',
    });
    return this.billingRepository.save(billing);
  }

  async update(dto: UpdateBillingDto, userId: string): Promise<Billing> {
    const billing = await this.findOneById(dto.id, userId);
    if (billing.enabled !== 'Y') {
      throw new BadRequestException('无法修改已删除的账单');
    }
    if (dto.billingCategoryId) {
      await this.billingCategoryService.assertUsable(
        dto.billingCategoryId,
        userId,
      );
    }
    // 未传的字段不在 dto 里（whitelist: true），Object.assign 会保留原值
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

  /**
   * 分页查询账单。
   *
   * 两种口径二选一：
   * - 传了 `familyId` → 家庭账本：该家庭全体已通过成员的账单（user_id IN (...)）
   * - 没传 → 个人账本：只查 requesterId 自己的
   *
   * `requesterId` 由 controller 从登录态取，**不是** dto.userId —— 后者来自请求体，不可信。
   * 家庭口径的鉴权（申请人是否属于该家庭）全部在 listFamilyBillingUserIds 里，
   * 非成员会直接抛 403，不会走到仓储层。
   */
  async findAll(query: QueryBillingDto, requesterId: string) {
    const { page = 1, pageSize = 10 } = query;

    let userIds: string[] | undefined;
    if (query.familyId) {
      userIds = await this.familyService.listFamilyBillingUserIds(
        query.familyId,
        requesterId,
      );
    }
    // 单人口径强制用登录态；家庭口径下 userId 让位给 userIds
    query.userId = userIds ? undefined : requesterId;

    // 树形分类：筛父分类时连子分类的账单一起返回（用户预期行为）
    if (query.billingCategoryId?.length) {
      query.billingCategoryId =
        await this.billingCategoryService.expandSubtreeIds(
          query.billingCategoryId,
        );
    }

    const { items, total } = await this.billingRepository.findList(
      query,
      userIds,
    );

    // ============================================================
    // 平台名：仍走快码缓存
    // 分类名：优先取 JOIN 出来的 billing_category.name，
    //         仅当账单没有 billingCategoryId 时才回落到快码（过渡期兜底）
    // ============================================================
    const platformCodeMap =
      await this.quickCodeCacheService.findByGroupValue('PLATFORM');
    const platformMap = new Map(
      platformCodeMap.map((code) => [code.value, code.label]),
    );

    const legacyFallback = process.env.BILLING_LEGACY_TYPE_FALLBACK !== 'false';
    const needsLegacyMap =
      legacyFallback && items.some((item) => !item.billingCategoryId);
    const billingTypeMap = needsLegacyMap
      ? new Map(
          (
            await this.quickCodeCacheService.findByGroupValue('BILLING_TYPE')
          ).map((code) => [code.value, code.label]),
        )
      : new Map<string, string>();

    // 格式化返回数据
    const formattedItems = items.map((item) => {
      const legacyName =
        legacyFallback && item.billingType
          ? billingTypeMap.get(item.billingType) || item.billingType
          : undefined;
      const categoryName = item.billingCategory?.name ?? legacyName ?? null;

      return {
        ...item,
        platformName: item.platform
          ? platformMap.get(item.platform) || item.platform
          : item.platform,
        billingCategoryId: item.billingCategoryId ?? null,
        billingCategoryName: categoryName,
        // 前端兼容：老字段继续下发，值优先取新分类名
        billingTypeName: categoryName,
        user: item.userId
          ? {
              id: item.userId,
              userCode: item.user?.userCode,
              name: item.user?.name,
              nickname: item.user?.nickname,
              avatar: item.user?.avatar,
            }
          : null,
      };
    });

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
    const rawResults = await this.billingRepository.getSummaryByPlatform(query);

    // 分组表达式的别名统一为 name
    return rawResults.map((row) => ({
      name: row.name,
      totalValue: parseFloat(row.totalValue) || 0,
    }));
  }
}
