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
} from './billing.dto';
import { getTimeInt } from '@app/utils';
@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(Billing)
    private billingRepository: Repository<Billing>,
  ) { }

  async create(dto: CreateBillingDto, userId: string): Promise<Billing> {
    const billing = this.billingRepository.create({
      ...dto,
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
      billingTime: getTimeInt(),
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
      type,
      address,
      page = 1,
      pageSize = 10,
    } = query;

    const qb = this.billingRepository
      .createQueryBuilder('billing')
      .where('billing.enabled = :enabled', { enabled: 'Y' });

    if (userId) {
      qb.andWhere('billing.userId = :userId', {
        userId,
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

    // type 精确匹配（多个）
    if (type?.length) {
      qb.andWhere('billing.type IN (:...type)', { type });
    }

    // address 模糊搜索
    if (address) {
      qb.andWhere('billing.address LIKE :address', {
        address: `%${address}%`,
      });
    }

    const [items, total] = await qb
      .orderBy('billing.billingTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      data: items,
      total,
      page,
      pageSize,
    };
  }
}
