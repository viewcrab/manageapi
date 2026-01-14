// billing.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Billing, EnabledStatus } from './entities/billing.entity';
import { BillingService } from './billing.service';
import { CreateBillingDto } from './dto/create-billing.dto';

describe('BillingService', () => {
  let service: BillingService;
  let repository: Repository<Billing>;

  const mockUserId = 'user-123';
  const mockBillingId = 'bill-456';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        {
          provide: getRepositoryToken(Billing),
          useClass: Repository,
        },
      ],
    })
      .overrideProvider(getRepositoryToken(Billing))
      .useValue({
        create: jest.fn(),
        save: jest.fn(),
        findOneBy: jest.fn(),
        findAndCount: jest.fn(),
      })
      .compile();

    service = module.get<BillingService>(BillingService);
    repository = module.get<Repository<Billing>>(getRepositoryToken(Billing));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new billing record', async () => {
      const dto: CreateBillingDto = {
        value: 99.9,
        platform: '京东',
        type: '日用品',
        billingTime: '2026-01-14T10:00:00Z',
      };

      const expectedBilling = {
        id: mockBillingId,
        ...dto,
        userId: mockUserId,
        billingTime: new Date(dto.billingTime),
        enabled: 'Y' as EnabledStatus,
        createTime: expect.any(Date),
      };

      (repository.create as jest.Mock).mockReturnValue(expectedBilling);
      (repository.save as jest.Mock).mockResolvedValue(expectedBilling);

      const result = await service.create(dto, mockUserId);

      expect(repository.create).toHaveBeenCalledWith({
        ...dto,
        userId: mockUserId,
        billingTime: new Date(dto.billingTime),
        enabled: 'Y',
      });
      expect(repository.save).toHaveBeenCalledWith(expectedBilling);
      expect(result).toEqual(expectedBilling);
    });
  });

  describe('update', () => {
    it('should update an existing billing', async () => {
      const existingBilling = {
        id: mockBillingId,
        userId: mockUserId,
        value: 50,
        platform: '超市',
        type: '食品',
        billingTime: new Date('2026-01-10T00:00:00Z'),
        enabled: 'Y' as EnabledStatus,
        createTime: new Date(),
      };

      const updateDto: CreateBillingDto = {
        value: 60,
        platform: '盒马',
        type: '生鲜',
        billingTime: '2026-01-15T00:00:00Z',
      };

      (repository.findOneBy as jest.Mock).mockResolvedValue(existingBilling);
      (repository.save as jest.Mock).mockImplementation((entity) => entity);

      const result = await service.update(mockBillingId, updateDto, mockUserId);

      expect(repository.findOneBy).toHaveBeenCalledWith({
        id: mockBillingId,
        userId: mockUserId,
        enabled: 'Y',
      });
      expect(result.value).toBe(60);
      expect(result.platform).toBe('盒马');
      expect(result.billingTime).toEqual(new Date(updateDto.billingTime));
    });

    it('should throw NotFoundException if billing not found', async () => {
      (repository.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(
        service.update(mockBillingId, {} as any, mockUserId),
      ).rejects.toThrow('账单不存在或已被删除');
    });
  });

  describe('softRemove', () => {
    it('should soft delete a billing', async () => {
      const existingBilling = {
        id: mockBillingId,
        userId: mockUserId,
        enabled: 'Y' as EnabledStatus,
      } as Billing;

      (repository.findOneBy as jest.Mock).mockResolvedValue(existingBilling);
      (repository.save as jest.Mock).mockResolvedValue({ ...existingBilling, enabled: 'N' });

      await service.softRemove(mockBillingId, mockUserId);

      expect(repository.findOneBy).toHaveBeenCalledWith({
        id: mockBillingId,
        userId: mockUserId,
        enabled: 'Y',
      });
      expect(existingBilling.enabled).toBe('N');
      expect(repository.save).toHaveBeenCalledWith(existingBilling);
    });
  });

  describe('findAll', () => {
    it('should return paginated billings with filters', async () => {
      const query = {
        userId: mockUserId,
        startTime: '2026-01-01T00:00:00Z',
        endTime: '2026-01-31T23:59:59Z',
        platform: ['京东', '超市'],
        type: ['日用品'],
        address: '北京',
        page: 1,
        pageSize: 10,
      };

      const mockBillings = [
        {
          id: '1',
          userId: mockUserId,
          value: 100,
          platform: '京东',
          type: '日用品',
          address: '北京市朝阳区',
          billingTime: new Date('2026-01-15'),
          enabled: 'Y',
        },
      ];

      // 注意：这里我们 mock findAndCount，但实际中建议用真实 QueryBuilder 测试
      // 更好的方式是使用内存 SQLite + 真实数据（见下方“集成测试”建议）
      (repository.findAndCount as jest.Mock).mockResolvedValue([mockBillings, 1]);

      // ⚠️ 由于我们 mock 了 Repository，无法测试 QueryBuilder 逻辑
      // 所以这个测试仅验证参数传递，不验证 SQL 正确性

      const result = await service.findAll(query);

      expect(result).toEqual({
        data: mockBillings,
        total: 1,
        page: 1,
        pageSize: 10,
      });
    });
  });
});