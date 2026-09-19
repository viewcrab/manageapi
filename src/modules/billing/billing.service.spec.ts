// modules/billing/billing.service.spec.ts
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'mock_nanoid_16'),
}));

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-1234'),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { BillingService } from './billing.service';
import { BillingRepository } from './billing.repository';
import { BillingCategoryService } from './billing-category.service';
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('BillingService', () => {
  let service: BillingService;
  let mockBillingRepository: any;
  let mockBillingCategoryService: any;

  const mockBilling = {
    id: 'billing_123',
    value: 100.5,
    platform: 'JD',
    billingType: 'FOOD',
    type: 'OUTPUT',
    userId: 'user_123',
    billingTime: 1234567890,
    billingDesc: '午餐消费',
    enabled: 'Y',
    updateTime: 1234567890,
  };

  beforeEach(async () => {
    mockBillingRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findById: jest.fn(),
      findList: jest.fn(),
      getSummaryByPlatform: jest.fn(),
    };

    mockBillingCategoryService = {
      assertUsable: jest.fn(),
      expandSubtreeIds: jest.fn((ids: string[]) => Promise.resolve(ids)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        {
          provide: BillingRepository,
          useValue: mockBillingRepository,
        },
        {
          provide: BillingCategoryService,
          useValue: mockBillingCategoryService,
        },
        {
          provide: QuickCodeCacheService,
          useValue: {
            findByGroupValue: jest.fn().mockResolvedValue([]),
          },
        },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('应该创建支出账单', async () => {
      const dto = {
        value: 100.5,
        platform: 'JD',
        billingType: 'FOOD',
        billingTime: 1234567890,
      };

      mockBillingRepository.create.mockReturnValue(mockBilling);
      mockBillingRepository.save.mockResolvedValue(mockBilling);

      const result = await service.create(dto, 'user_123');

      expect(result).toBeDefined();
      expect(result.type).toBe('OUTPUT');
      expect(mockBillingRepository.create).toHaveBeenCalled();
    });

    it('没有用户ID时应该抛出异常', async () => {
      const dto = {
        value: 100.5,
        billingTime: 1234567890,
      };

      await expect(service.create(dto, '')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findOneById', () => {
    it('应该返回账单详情', async () => {
      mockBillingRepository.findById.mockResolvedValue(mockBilling);

      const result = await service.findOneById('billing_123', 'user_123');

      expect(result).toEqual(mockBilling);
    });

    it('账单不存在时应该抛出异常', async () => {
      mockBillingRepository.findById.mockResolvedValue(null);

      await expect(
        service.findOneById('not_exist', 'user_123'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('softRemove', () => {
    it('应该软删除账单', async () => {
      const billing = { ...mockBilling, enabled: 'Y' };
      mockBillingRepository.findById.mockResolvedValue(billing);
      mockBillingRepository.save.mockResolvedValue({
        ...billing,
        enabled: 'N',
      });

      await service.softRemove('billing_123', 'user_123');

      expect(mockBillingRepository.save).toHaveBeenCalled();
      expect(billing.enabled).toBe('N');
    });
  });

  describe('update', () => {
    it('已删除账单不能修改', async () => {
      mockBillingRepository.findById.mockResolvedValue({
        ...mockBilling,
        enabled: 'N',
      });
      await expect(
        service.update({ id: 'billing_123' } as any, 'user_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('正常更新并刷新 updateTime', async () => {
      mockBillingRepository.findById.mockResolvedValue({ ...mockBilling });
      mockBillingRepository.save.mockResolvedValue({
        ...mockBilling,
        value: 200,
      });
      const result = await service.update(
        { id: 'billing_123', value: 200 } as any,
        'user_123',
      );
      expect(result.value).toBe(200);
      expect(mockBillingRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ updateTime: expect.any(Number) }),
      );
    });
  });

  describe('findAll', () => {
    it('分类名优先取 JOIN 出的 billing_category.name，不再查 BILLING_TYPE 快码', async () => {
      mockBillingRepository.findList.mockResolvedValue({
        items: [
          {
            ...mockBilling,
            billingCategoryId: 'cat_food',
            billingCategory: { id: 'cat_food', name: '餐饮' },
            billingType: null,
            user: { userCode: 'u1', name: '张三' },
          },
          {
            ...mockBilling,
            billingCategoryId: 'cat_car',
            billingCategory: { id: 'cat_car', name: '交通' },
            billingType: null,
            platform: 'UNKNOWN_PLATFORM',
          },
        ],
        total: 2,
      });
      const qcService: any = (service as any).quickCodeCacheService;
      qcService.findByGroupValue.mockResolvedValue([
        { value: 'JD', label: '京东' },
      ]);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.list[0].billingCategoryName).toBe('餐饮');
      expect(result.list[0].billingTypeName).toBe('餐饮');
      expect(result.list[0].billingCategoryId).toBe('cat_food');
      expect(result.list[0].platformName).toBe('京东');
      expect(result.list[1].platformName).toBe('UNKNOWN_PLATFORM');
      expect(result.list[1].user).not.toBeNull();
      // 每行都有 billingCategoryId → 不该再去查 BILLING_TYPE 快码
      expect(qcService.findByGroupValue).toHaveBeenCalledTimes(1);
      expect(qcService.findByGroupValue).toHaveBeenCalledWith('PLATFORM');
    });

    it('账单没有 billingCategoryId 时回落快码（过渡期兜底）', async () => {
      mockBillingRepository.findList.mockResolvedValue({
        items: [{ ...mockBilling, billingCategoryId: null }],
        total: 1,
      });
      // 第一次返回平台快码，第二次返回类型快码
      const qcService: any = (service as any).quickCodeCacheService;
      qcService.findByGroupValue
        .mockResolvedValueOnce([{ value: 'JD', label: '京东' }])
        .mockResolvedValueOnce([{ value: 'FOOD', label: '餐饮' }]);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.list[0].billingCategoryName).toBe('餐饮');
      expect(result.list[0].billingTypeName).toBe('餐饮');
    });

    it('筛父分类时会展开子树 id', async () => {
      mockBillingRepository.findList.mockResolvedValue({
        items: [],
        total: 0,
      });
      mockBillingCategoryService.expandSubtreeIds.mockResolvedValue([
        'cat_food',
        'cat_breakfast',
      ]);

      await service.findAll({
        page: 1,
        pageSize: 10,
        billingCategoryId: ['cat_food'],
      });

      expect(mockBillingCategoryService.expandSubtreeIds).toHaveBeenCalledWith([
        'cat_food',
      ]);
      expect(mockBillingRepository.findList).toHaveBeenCalledWith(
        expect.objectContaining({
          billingCategoryId: ['cat_food', 'cat_breakfast'],
        }),
      );
    });
  });

  describe('getSummaryByPlatform', () => {
    it('按类型字段聚合平台汇总（别名统一为 name）', async () => {
      mockBillingRepository.getSummaryByPlatform.mockResolvedValue([
        { name: 'JD', totalValue: '100.5' },
        { name: 'TB', totalValue: '0' },
      ]);
      const result = await service.getSummaryByPlatform({
        type: 'platform',
      } as any);
      expect(result).toEqual([
        { name: 'JD', totalValue: 100.5 },
        { name: 'TB', totalValue: 0 },
      ]);
    });
  });

  describe('分类可见性校验', () => {
    it('创建账单时校验分类可用（公共或本人私有）', async () => {
      mockBillingRepository.create.mockReturnValue(mockBilling);
      mockBillingRepository.save.mockResolvedValue(mockBilling);

      await service.create(
        {
          value: 100.5,
          billingCategoryId: 'cat_food',
          billingTime: 1234567890,
        },
        'user_123',
      );

      expect(mockBillingCategoryService.assertUsable).toHaveBeenCalledWith(
        'cat_food',
        'user_123',
      );
    });

    it('未传分类时不校验', async () => {
      mockBillingRepository.create.mockReturnValue(mockBilling);
      mockBillingRepository.save.mockResolvedValue(mockBilling);

      await service.create(
        { value: 100.5, billingTime: 1234567890 },
        'user_123',
      );

      expect(mockBillingCategoryService.assertUsable).not.toHaveBeenCalled();
    });
  });
});
