// modules/billing/billing-category.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull } from 'typeorm';
import { BillingCategoryRepository } from './billing-category.repository';
import { BillingCategory } from './entities/billing-category.entity';
import { Billing } from './billing.entity';

describe('BillingCategoryRepository', () => {
  let repository: BillingCategoryRepository;
  let repo: any;

  beforeEach(async () => {
    repo = { findOneBy: jest.fn(), findBy: jest.fn(), find: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingCategoryRepository,
        { provide: getRepositoryToken(BillingCategory), useValue: repo },
        {
          provide: getRepositoryToken(Billing),
          useValue: { count: jest.fn() },
        },
      ],
    }).compile();

    repository = module.get<BillingCategoryRepository>(
      BillingCategoryRepository,
    );
  });

  describe('findByNameAndOwner', () => {
    /**
     * 回归：分类是软删的，预检若不过滤 enabled，软删行会一直占着名字 ——
     * 删掉「夜宵」之后再建「夜宵」会被拦下，报一句指向看不见的分类的「已存在同名分类」。
     */
    it('只查启用中的分类（软删行让出名字）', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await repository.findByNameAndOwner('夜宵', 'user_1');

      expect(repo.findOneBy).toHaveBeenCalledWith({
        name: '夜宵',
        enabled: 'Y',
        userId: 'user_1',
      });
    });

    it('userId 为 null 时查公共分类', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await repository.findByNameAndOwner('餐饮', null);

      expect(repo.findOneBy).toHaveBeenCalledWith({
        name: '餐饮',
        enabled: 'Y',
        userId: IsNull(),
      });
    });
  });
});
