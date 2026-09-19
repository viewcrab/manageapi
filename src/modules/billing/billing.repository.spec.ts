// modules/billing/billing.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BillingRepository } from './billing.repository';
import { Billing } from './billing.entity';
import { BillingCategory } from './entities/billing-category.entity';

function createMockQB() {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
    getRawMany: jest.fn(),
  };
}

describe('BillingRepository', () => {
  let repository: BillingRepository;
  let repo: any;
  let categoryRepo: any;
  let qb: any;
  let dataSource: any;

  const billing: Billing = {
    id: 'billing_1',
    userId: 'user_1',
    value: 100.5,
    platform: 'JD',
    billingType: 'FOOD',
    type: 'OUTPUT',
    billingTime: 1234567890,
    billingDesc: null,
    address: null,
    enabled: 'Y',
    user: { id: 'user_1' } as any,
    updateTime: 1234567890,
    createTime: 1234567890,
  } as unknown as Billing;

  beforeEach(async () => {
    repo = {
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    qb = createMockQB();
    repo.createQueryBuilder.mockReturnValue(qb);
    categoryRepo = { createQueryBuilder: jest.fn() };
    dataSource = { query: jest.fn().mockResolvedValue([]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingRepository,
        { provide: getRepositoryToken(Billing), useValue: repo },
        {
          provide: getRepositoryToken(BillingCategory),
          useValue: categoryRepo,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    repository = module.get<BillingRepository>(BillingRepository);
  });

  it('应该被定义', () => {
    expect(repository).toBeDefined();
  });

  describe('findById', () => {
    it('按 id + 归属用户查询未删除账单', async () => {
      repo.findOneBy.mockResolvedValue(billing);
      const result = await repository.findById('billing_1', 'user_1');
      expect(repo.findOneBy).toHaveBeenCalledWith({
        id: 'billing_1',
        userId: 'user_1',
        enabled: 'Y',
      });
      expect(result).toBe(billing);
    });
  });

  describe('findList', () => {
    it('默认仅 enabled=Y + 分页排序', async () => {
      qb.getManyAndCount.mockResolvedValue([[billing], 1]);
      const result = await repository.findList({ page: 2, pageSize: 5 });

      expect(qb.where).toHaveBeenCalledWith('billing.enabled = :enabled', {
        enabled: 'Y',
      });
      expect(qb.orderBy).toHaveBeenCalledWith('billing.billingTime', 'DESC');
      expect(qb.skip).toHaveBeenCalledWith(5);
      expect(qb.take).toHaveBeenCalledWith(5);
      expect(result).toEqual({ items: [billing], total: 1 });
    });

    it('全部过滤条件追加 andWhere', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.findList({
        userId: 'user_1',
        type: 'OUTPUT',
        startTime: 100,
        endTime: 200,
        platform: ['JD', 'TB'],
        billingType: ['FOOD'],
        billingCategoryId: ['cat_food'],
        address: '北京',
        page: 1,
        pageSize: 10,
      });

      const andWhereCalls = qb.andWhere.mock.calls.map((c: any[]) => c[0]);
      expect(andWhereCalls).toContain('billing.userId = :userId');
      expect(andWhereCalls).toContain('billing.type = :type');
      expect(andWhereCalls).toContain('billing.billingTime >= :startTime');
      expect(andWhereCalls).toContain('billing.billingTime <= :endTime');
      expect(andWhereCalls).toContain('billing.platform IN (:...platform)');
      expect(andWhereCalls).toContain(
        'billing.billingType IN (:...billingType)',
      );
      expect(andWhereCalls).toContain(
        'billing.billingCategoryId IN (:...billingCategoryId)',
      );
      expect(andWhereCalls).toContain('billing.address LIKE :address');
    });

    it('JOIN 出分类名，且不按 category.enabled 过滤（软删分类的历史账单仍要显示名字）', async () => {
      qb.getManyAndCount.mockResolvedValue([[billing], 1]);
      await repository.findList({ page: 1, pageSize: 10 });

      const joinCalls = qb.leftJoinAndSelect.mock.calls.map(
        (c: any[]) => c as [string, string],
      );
      expect(joinCalls).toContainEqual(['billing.billingCategory', 'category']);
      // 投影里必须显式列出新列，否则静默读回 null
      const selected: string[] = qb.select.mock.calls[0][0];
      expect(selected).toContain('billing.billingCategoryId');
      expect(selected).toContain('category.name');
    });

    it('家庭口径：userIds 走 IN 查询，同时取代单人的 userId 条件', async () => {
      qb.getManyAndCount.mockResolvedValue([[billing], 1]);

      await repository.findList(
        { userId: '不该生效', page: 1, pageSize: 10 },
        ['me', 'wife'],
      );

      const andWhereCalls = qb.andWhere.mock.calls.map((c: any[]) => c[0]);
      expect(andWhereCalls).toContain('billing.userId IN (:...userIds)');
      expect(andWhereCalls).not.toContain('billing.userId = :userId');
      expect(qb.andWhere).toHaveBeenCalledWith(
        'billing.userId IN (:...userIds)',
        { userIds: ['me', 'wife'] },
      );
    });

    it('家庭口径 fail-closed：userIds 为空数组时返回空结果，不查库也不退化成全站账单', async () => {
      const result = await repository.findList({ page: 1, pageSize: 10 }, []);

      expect(result).toEqual({ items: [], total: 0 });
      // 一条 SQL 都不该发出去，更不该生成 `IN ()`（非法 SQL）
      expect(qb.getManyAndCount).not.toHaveBeenCalled();
      const andWhereCalls = qb.andWhere.mock.calls.map((c: any[]) => c[0]);
      expect(andWhereCalls).not.toContain('billing.userId IN (:...userIds)');
      // 「不带 userId 条件」是本用例最危险的退化路径：那会变成全站账单
      expect(andWhereCalls).not.toContain('billing.userId = :userId');
    });
  });

  describe('getSummaryByPlatform', () => {
    it('按 type 分组汇总', async () => {
      qb.getRawMany.mockResolvedValue([
        { platform: 'JD', totalValue: '100.5' },
      ]);
      const result = await repository.getSummaryByPlatform({
        userId: 'user_1',
        type: 'platform',
      });
      expect(qb.groupBy).toHaveBeenCalledWith('billing.platform');
      expect(result[0].totalValue).toBe('100.5');
    });

    it('带时间范围时追加过滤', async () => {
      qb.getRawMany.mockResolvedValue([]);
      await repository.getSummaryByPlatform({
        userId: 'user_1',
        type: 'platform',
        startTime: 100,
        endTime: 200,
      });
      const andWhereCalls = qb.andWhere.mock.calls.map((c: any[]) => c[0]);
      expect(andWhereCalls).toContain('billing.billingTime >= :startTime');
      expect(andWhereCalls).toContain('billing.billingTime <= :endTime');
    });

    it('按分类汇总时 JOIN 分类表并用 category.name 分组', async () => {
      qb.getRawMany.mockResolvedValue([]);
      await repository.getSummaryByPlatform({
        userId: 'user_1',
        type: 'billingCategoryId',
      });
      expect(qb.leftJoin).toHaveBeenCalledWith(
        'billing.billingCategory',
        'category',
      );
      expect(qb.select).toHaveBeenCalledWith('category.name', 'name');
      expect(qb.groupBy).toHaveBeenCalledWith('category.name');
    });

    it('未知的 type 回落按平台分组（白名单兜底，不再拼接 SQL）', async () => {
      qb.getRawMany.mockResolvedValue([]);
      await repository.getSummaryByPlatform({
        userId: 'user_1',
        type: 'billing.platform FROM billing' as any,
      });
      expect(qb.select).toHaveBeenCalledWith('billing.platform', 'name');
      expect(qb.groupBy).toHaveBeenCalledWith('billing.platform');
    });
  });

  describe('ensureTables —— owner_key 生成列', () => {
    /** 按 SQL 内容分派 information_schema 探测结果，DDL 记进 executed */
    const mockSchema = ({
      hasOwnerKey,
      expr,
      executed,
    }: {
      hasOwnerKey: boolean;
      expr: string | null;
      executed: string[];
    }) => {
      dataSource.query.mockImplementation((sql: string, params?: string[]) => {
        if (sql.includes('generation_expression')) {
          return Promise.resolve(expr === null ? [] : [{ expr }]);
        }
        if (sql.includes('information_schema.columns')) {
          const isOwnerKey = params?.[1] === 'owner_key';
          return Promise.resolve([{ c: isOwnerKey && hasOwnerKey ? 1 : 0 }]);
        }
        // 索引一律当作已存在，避免噪音；排序规则探测返回空以跳过 CONVERT
        if (sql.includes('information_schema.statistics')) {
          return Promise.resolve([{ c: 1 }]);
        }
        if (sql.includes('table_collation')) {
          return Promise.resolve([]);
        }
        executed.push(sql);
        return Promise.resolve([]);
      });
    };

    it('旧表达式（无 enabled 判断）会被就地 MODIFY，让软删行让出名字', async () => {
      const executed: string[] = [];
      mockSchema({
        hasOwnerKey: true,
        expr: "ifnull(`user_id`,'__SYSTEM__')",
        executed,
      });

      await repository.ensureTables();

      const modify = executed.find((sql) => sql.includes('MODIFY COLUMN'));
      expect(modify).toBeDefined();
      expect(modify).toContain('`enabled`');
      expect(modify).toContain('NULL');
    });

    it('表达式已含 enabled 判断时不再改动（幂等）', async () => {
      const executed: string[] = [];
      mockSchema({
        hasOwnerKey: true,
        expr: "if(`enabled` = 'Y',ifnull(`user_id`,'__SYSTEM__'),NULL)",
        executed,
      });

      await repository.ensureTables();

      expect(executed.some((sql) => sql.includes('MODIFY COLUMN'))).toBe(false);
      // ensureBillingColumns 会正常给 billing 补列，这里只关心 owner_key 别再动
      expect(
        executed.some(
          (sql) => sql.includes('ADD COLUMN') && sql.includes('owner_key'),
        ),
      ).toBe(false);
    });

    it('缺列时 ADD COLUMN 的表达式带 enabled 判断', async () => {
      const executed: string[] = [];
      mockSchema({ hasOwnerKey: false, expr: null, executed });

      await repository.ensureTables();

      const add = executed.find(
        (sql) => sql.includes('ADD COLUMN') && sql.includes('owner_key'),
      );
      expect(add).toBeDefined();
      expect(add).toContain('`enabled`');
    });

    it('取不到生成列表达式时不动 DDL（宁可不改也不盲改）', async () => {
      const executed: string[] = [];
      mockSchema({ hasOwnerKey: true, expr: null, executed });

      await repository.ensureTables();

      expect(executed.some((sql) => sql.includes('MODIFY COLUMN'))).toBe(false);
    });
  });
});
