// billing.service.integration.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Billing } from './entities/billing.entity';
import { BillingService } from './billing.service';

describe('BillingService (Integration)', () => {
  let service: BillingService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Billing],
          synchronize: true,
          logging: false,
        }),
        TypeOrmModule.forFeature([Billing]),
      ],
      providers: [BillingService],
    }).compile();

    service = module.get<BillingService>(BillingService);
  });

  beforeEach(async () => {
    // 清空表
    const repo = module.get('BillingRepository');
    await repo.clear();
  });

  it('should filter by platform and address', async () => {
    // 插入测试数据
    await service.create(
      {
        value: 100,
        platform: '京东',
        type: '日用品',
        address: '北京市海淀区',
        billingTime: '2026-01-14T10:00:00Z',
      },
      'user1',
    );

    await service.create(
      {
        value: 200,
        platform: '超市',
        type: '食品',
        address: '上海市浦东新区',
        billingTime: '2026-01-15T10:00:00Z',
      },
      'user1',
    );

    const result = await service.findAll({
      userId: 'user1',
      platform: ['京东'],
      address: '北京',
      page: 1,
      pageSize: 10,
    });

    expect(result.total).toBe(1);
    expect(result.data[0].platform).toBe('京东');
    expect(result.data[0].address).toContain('北京');
  });
});