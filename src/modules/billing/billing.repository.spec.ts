// modules/billing/billing.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BillingRepository } from './billing.repository';
import { Billing } from './billing.entity';

function createMockQB() {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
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
  let qb: any;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingRepository,
        { provide: getRepositoryToken(Billing), useValue: repo },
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
      expect(andWhereCalls).toContain('billing.address LIKE :address');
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
  });
});
