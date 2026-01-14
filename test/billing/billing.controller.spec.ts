// billing.controller.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';

describe('BillingController', () => {
  let controller: BillingController;
  let service: BillingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BillingController],
      providers: [
        {
          provide: BillingService,
          useValue: {
            create: jest.fn(),
            update: jest.fn(),
            softRemove: jest.fn(),
            findAll: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<BillingController>(BillingController);
    service = module.get<BillingService>(BillingService);
  });

  it('should call service.create on POST', async () => {
    const dto = { value: 100, platform: 'test', type: 'test', billingTime: '2026-01-01T00:00:00Z' };
    const user = { id: 'user1' };

    await controller.create(dto, user);

    expect(service.create).toHaveBeenCalledWith(dto, 'user1');
  });
});