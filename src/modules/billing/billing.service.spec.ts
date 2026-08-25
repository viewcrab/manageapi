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
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('BillingService', () => {
  let service: BillingService;
  let mockBillingRepository: any;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        {
          provide: BillingRepository,
          useValue: mockBillingRepository,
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
});
