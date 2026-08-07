// billing.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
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
import { QuickCodeService } from '@app/modules/quickCode/quickCode.service';

export interface PlatformSummary {
  name: string;
  totalValue: number;
}

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(Billing)
    private billingRepository: Repository<Billing>,
    private quickCodeService: QuickCodeService,
  ) { }

  async create(dto: CreateBillingDto, userId: string): Promise<Billing> {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }
    // type 统一转大写：未传默认 OUTPUT（支出）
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
    // billingTime 是「账单发生时间」，由 dto 决定，未传则保留原值
    // 不再覆盖为当前时间；只刷新 updateTime（更新时间戳）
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
      qb.andWhere('billing.userId = :userId', {
        userId,
      });
    }
    if (type) {
      qb.andWhere('billing.type = :type', {
        type,
      });
    }
    // 时间范围
    if (startTime) {
      qb.andWhere('billing.billingTime >= :startTime', {
        startTime,
      });
    }
    if (endTime) {
      qb.andWhere('billing.billingTime <= :endTime', {
        endTime,
      });
    }

    // platform 精确匹配（多个）
    if (platform?.length) {
      qb.andWhere('billing.platform IN (:...platform)', { platform });
    }

    // billingType 精确匹配（多个）
    if (billingType?.length) {
      qb.andWhere('billing.billingType IN (:...billingType)', { billingType });
    }

    // address 模糊搜索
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

    // 查询快码组数据
    const [platformCodes, billingTypeCodes] = await Promise.all([
      this.quickCodeService.findByGroupValue('PLATFORM'),
      this.quickCodeService.findByGroupValue('BILLING_TYPE'),
    ]);

    // 创建快码映射表
    const platformMap = new Map(
      platformCodes.map((code) => [code.value, code.label]),
    );
    const billingTypeMap = new Map(
      billingTypeCodes.map((code) => [code.value, code.label]),
    );

    // 格式化返回数据，包含用户信息和快码名称
    const formattedItems = items.map((item) => ({
      ...item,
      platformName: item.platform
        ? platformMap.get(item.platform)
        : item.platform,
      billingTypeName: item.billingType
        ? billingTypeMap.get(item.billingType)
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
    // type 是分组维度（'billingType' 或 'platform'），收支类型统一默认查支出 'OUTPUT'
    const inOutType = 'OUTPUT';

    let qb = this.billingRepository
      .createQueryBuilder('billing')
      .select(`billing.${type}`, `${type}`)
      .addSelect('SUM(billing.value)', 'totalValue')
      .where('billing.userId = :userId', { userId })
      .andWhere('billing.enabled = :enabled', { enabled: 'Y' })
      .andWhere('billing.type = :inOutType', { inOutType });

    // 时间过滤
    if (startTime) {
      qb = qb.andWhere('billing.billingTime >= :startTime', {
        startTime,
      });
    }
    if (endTime) {
      qb = qb.andWhere('billing.billingTime <= :endTime', {
        endTime,
      });
    }

    qb.groupBy(`billing.${type}`);

    const rawResults = await qb.getRawMany();

    // 转换 totalValue 为 number（TypeORM 返回字符串）
    // type 是分组维度变量（'billingType' 或 'platform'），用 row[type] 动态取对应列
    return rawResults.map((row) => ({
      name: row[type] as string,
      totalValue: parseFloat(row.totalValue) || 0,
    }));
  }
}
