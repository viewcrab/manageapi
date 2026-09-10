// modules/billing/billing.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { Billing } from './billing.entity';
import { QueryBillingDto, BillingSummaryDto } from './billing.dto';

/**
 * 账单仓储层：封装 Billing 实体的数据访问（列表/汇总查询下沉，快码富化仍留在 Service）。
 */
@Injectable()
export class BillingRepository {
  constructor(
    @InjectRepository(Billing)
    private readonly repo: Repository<Billing>,
  ) {}

  /** 按 ID + 归属用户查询未删除账单 */
  findById(id: string, userId: string): Promise<Billing | null> {
    return this.repo.findOneBy({ id, userId, enabled: 'Y' });
  }

  /** 构造未持久化的 Billing 实例 */
  create(entityLike: DeepPartial<Billing>): Billing {
    return this.repo.create(entityLike);
  }

  /** 保存账单 */
  save(billing: Billing): Promise<Billing> {
    return this.repo.save(billing);
  }

  /** 分页查询（带 user 关联）。逻辑从 billing.service.findAll 下沉，返回原始行 */
  async findList(
    query: QueryBillingDto,
  ): Promise<{ items: Billing[]; total: number }> {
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

    const qb = this.repo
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
        // 记账成员：必须显式列出，否则列表查不回来 —— 前端编辑时拿不到原值，
        // 保存会把 member 覆盖成默认值
        'billing.member',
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

    return { items, total };
  }

  /** 按平台汇总支出金额。逻辑从 billing.service.getSummaryByPlatform 下沉 */
  async getSummaryByPlatform(
    query: BillingSummaryDto,
  ): Promise<Array<Record<string, string>>> {
    const { userId, startTime, endTime, type } = query;
    const inOutType = 'OUTPUT';

    let qb = this.repo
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

    return qb.getRawMany();
  }
}
