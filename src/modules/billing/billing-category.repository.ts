import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, In, IsNull, Repository } from 'typeorm';
import { BillingCategory } from './entities/billing-category.entity';
import { Billing } from './billing.entity';
import { QueryBillingCategoryDto } from './billing-category.dto';

/**
 * 账单分类仓储层：封装 billing_category 的数据访问。
 * Service 只依赖本类，不直接触碰 TypeORM Repository。
 */
@Injectable()
export class BillingCategoryRepository {
  constructor(
    @InjectRepository(BillingCategory)
    private readonly repo: Repository<BillingCategory>,
    @InjectRepository(Billing)
    private readonly billingRepo: Repository<Billing>,
  ) {}

  findById(id: string): Promise<BillingCategory | null> {
    return this.repo.findOneBy({ id });
  }

  /**
   * 归属范围内查同名（userId 为 null 时查公共分类）。
   *
   * 只查 `enabled='Y'`：分类是软删的，软删行不该继续占着名字 —— 否则删掉「夜宵」
   * 之后再建「夜宵」会在这里被拦下，报一句指向一个看不见的分类的「已存在同名分类」。
   * DB 侧唯一键用 owner_key 生成列做了同样的事（软删行取 NULL 让位），两边保持一致。
   */
  findByNameAndOwner(
    name: string,
    userId: string | null,
  ): Promise<BillingCategory | null> {
    return this.repo.findOneBy({
      name,
      enabled: 'Y',
      userId: userId === null ? IsNull() : userId,
    });
  }

  findByParentId(parentId: string): Promise<BillingCategory[]> {
    return this.repo.findBy({ parentId, enabled: 'Y' });
  }

  /** 子树：path 以 `/<parent.path>/` 开头（前缀是常量，走得上 idx_billing_category_path） */
  findByPathPrefix(pathPrefix: string): Promise<BillingCategory[]> {
    return this.repo
      .createQueryBuilder('c')
      .where('c.path LIKE :prefix', { prefix: `${pathPrefix}/%` })
      .getMany();
  }

  create(entityLike: DeepPartial<BillingCategory>): BillingCategory {
    return this.repo.create(entityLike);
  }

  save(category: BillingCategory): Promise<BillingCategory> {
    return this.repo.save(category);
  }

  countByPid(parentId: string): Promise<number> {
    return this.repo.countBy({ parentId, enabled: 'Y' });
  }

  async update(id: string, patch: Partial<BillingCategory>): Promise<void> {
    await this.repo.update(id, patch);
  }

  /** 系统公共分类（user_id IS NULL，未删除） */
  findSystemEnabled(): Promise<BillingCategory[]> {
    return this.repo.find({
      where: { userId: IsNull(), enabled: 'Y' },
      order: { sort: 'ASC', createTime: 'ASC' },
    });
  }

  /** 某个用户的私有分类（未删除） */
  findUserEnabled(userId: string): Promise<BillingCategory[]> {
    return this.repo.find({
      where: { userId, enabled: 'Y' },
      order: { sort: 'ASC', createTime: 'ASC' },
    });
  }

  /** 后台列表：公共 ∪ 全部用户私有，带可选筛选（未删除） */
  async findAdminList(
    query: QueryBillingCategoryDto,
  ): Promise<BillingCategory[]> {
    const { keyword, source, userId } = query;
    const qb = this.repo
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.user', 'user')
      .where('c.enabled = :enabled', { enabled: 'Y' });

    if (keyword) {
      qb.andWhere('c.name LIKE :keyword', { keyword: `%${keyword}%` });
    }
    if (source === 'system') {
      qb.andWhere('c.userId IS NULL');
    } else if (source === 'user') {
      qb.andWhere('c.userId IS NOT NULL');
    }
    if (userId) {
      qb.andWhere('c.userId = :userId', { userId });
    }

    return qb
      .orderBy('c.sort', 'ASC')
      .addOrderBy('c.createTime', 'ASC')
      .getMany();
  }

  /** 每个分类的账单数（含软删账单？不含——enabled='N' 的账单不该计入） */
  async countBillsByCategoryIds(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows: Array<{ billing_category_id: string; c: number | string }> =
      await this.billingRepo
        .createQueryBuilder('billing')
        .select('billing.billingCategoryId', 'billing_category_id')
        .addSelect('COUNT(*)', 'c')
        .where('billing.billingCategoryId IN (:...ids)', { ids })
        .andWhere('billing.enabled = :enabled', { enabled: 'Y' })
        .groupBy('billing.billingCategoryId')
        .getRawMany();

    return new Map(
      rows.map((row) => [
        row.billing_category_id,
        parseInt(String(row.c ?? '0'), 10),
      ]),
    );
  }

  /** 按 id 批量取（用于展开子树筛选） */
  findByIds(ids: string[]): Promise<BillingCategory[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.repo.find({ where: { id: In(ids) } });
  }
}
