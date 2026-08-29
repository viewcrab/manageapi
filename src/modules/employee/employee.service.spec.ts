// src/modules/employee/employee.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { EmployeeService } from './employee.service';
import { EmployeeRepository } from './employee.repository';
import { EmployeeAttachmentRepository } from './employee-attachment.repository';
import { EmployeeLogRepository } from './employee-log.repository';
import { UserRepository } from '@app/modules/user/user.repository';
import { ArchitectureRepository } from '@app/modules/architecture/architecture.repository';
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';
import { EMPLOYEE_STATUS } from './employee.constants';
import { encryptBankCard, decryptBankCard } from './employee.utils';

/** 构造带基础关联的 Employee 实体（近似真实查询返回） */
function makeEmployee(overrides: Record<string, any> = {}) {
  return {
    userId: 'user_100',
    employeeNo: 'EMP26000001',
    entryDate: '2026-01-01',
    status: EMPLOYEE_STATUS.ACTIVE,
    positionCode: 'BACKEND',
    positionLevelCode: 'P6',
    architectureId: null,
    supervisorId: null,
    workPhone: '010-88886666',
    workEmail: 'a@itv.com',
    bankCardNo: null,
    bankName: null,
    version: 0,
    isDeleted: 0,
    gmtCreate: new Date('2026-01-01'),
    gmtModified: new Date('2026-01-01'),
    user: {
      id: 'user_100',
      userCode: 'zs',
      name: '张三',
      mobile: '13800138000',
      avatar: null,
    },
    architecture: null,
    supervisor: null,
    ...overrides,
  };
}

describe('EmployeeService', () => {
  let service: EmployeeService;
  let employeeRepo: any;
  let attachmentRepo: any;
  let logRepo: any;
  let userRepo: any;
  let archRepo: any;
  let quickCode: any;

  beforeEach(async () => {
    employeeRepo = {
      findByUserId: jest.fn(),
      findByUserIdIncludeDeleted: jest.fn(),
      findByEmployeeNo: jest.fn(),
      existsByEmployeeNo: jest.fn(),
      findLastEmployeeNoByPrefix: jest.fn(),
      findList: jest.fn(),
      findDetail: jest.fn(),
      findSubordinates: jest.fn(),
      createEmployeeTx: jest.fn(),
      updateEmployeeTx: jest.fn(),
      resignTx: jest.fn(),
      deleteEmployeeTx: jest.fn(),
      restoreEmployeeTx: jest.fn(),
      save: jest.fn(),
    };
    attachmentRepo = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
      batchSoftDelete: jest.fn(),
      findByCategory: jest.fn(),
    };
    logRepo = {
      create: jest.fn(),
      save: jest.fn(),
      findByUserId: jest.fn(),
      findByOperator: jest.fn(),
    };
    userRepo = { findById: jest.fn() };
    archRepo = { findById: jest.fn() };
    quickCode = { findByGroupValue: jest.fn().mockResolvedValue([]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeService,
        { provide: EmployeeRepository, useValue: employeeRepo },
        { provide: EmployeeAttachmentRepository, useValue: attachmentRepo },
        { provide: EmployeeLogRepository, useValue: logRepo },
        { provide: UserRepository, useValue: userRepo },
        { provide: ArchitectureRepository, useValue: archRepo },
        { provide: QuickCodeCacheService, useValue: quickCode },
      ],
    }).compile();

    service = module.get<EmployeeService>(EmployeeService);
  });

  describe('create', () => {
    it('should create employee successfully', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        name: '张三',
        mobile: '13800138000',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      employeeRepo.existsByEmployeeNo.mockResolvedValue(false);
      employeeRepo.findLastEmployeeNoByPrefix.mockResolvedValue(null);
      employeeRepo.createEmployeeTx.mockImplementation(({ employeeData }) =>
        makeEmployee({
          userId: employeeData.userId,
          employeeNo: employeeData.employeeNo,
        }),
      );

      const result = await service.create(
        { userId: 'user_100', entryDate: '2026-01-01' },
        'operator_1',
      );

      expect(employeeRepo.createEmployeeTx).toHaveBeenCalled();
      expect(result.userId).toBe('user_100');
      expect(result.employeeNo).toBe('EMP26000001');
    });

    it('should throw error when user not found', async () => {
      userRepo.findById.mockResolvedValue(null);
      await expect(
        service.create({ userId: 'user_100', entryDate: '2026-01-01' }, 'op'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw error when user already employee', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(makeEmployee());
      await expect(
        service.create({ userId: 'user_100', entryDate: '2026-01-01' }, 'op'),
      ).rejects.toThrow(ConflictException);
    });

    it('should generate employee_no when not provided', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      employeeRepo.findLastEmployeeNoByPrefix.mockResolvedValue('EMP26000001');
      employeeRepo.existsByEmployeeNo.mockResolvedValue(false);
      employeeRepo.createEmployeeTx.mockImplementation(({ employeeData }) =>
        makeEmployee({ employeeNo: employeeData.employeeNo }),
      );

      const result = await service.create(
        { userId: 'user_100', entryDate: '2026-01-01' },
        'op',
      );
      expect(result.employeeNo).toBe('EMP26000002');
      expect(employeeRepo.existsByEmployeeNo).toHaveBeenCalledWith(
        'EMP26000002',
      );
    });

    it('should throw error when employee_no exists', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      employeeRepo.existsByEmployeeNo.mockResolvedValue(true);
      await expect(
        service.create(
          {
            userId: 'user_100',
            entryDate: '2026-01-01',
            employeeNo: 'EMP26000001',
          },
          'op',
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw error when supervisor not found', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      employeeRepo.findByUserId.mockResolvedValue(null); // 上级不存在
      await expect(
        service.create(
          {
            userId: 'user_100',
            entryDate: '2026-01-01',
            supervisorId: 'user_999',
          },
          'op',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw error when cycle supervisor', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      // 上级 user_200 的上级链最终指向 user_100（自己）
      employeeRepo.findByUserId.mockImplementation((id: string) => {
        if (id === 'user_200') {
          return makeEmployee({ userId: 'user_200', supervisorId: 'user_100' });
        }
        if (id === 'user_100') {
          return makeEmployee({ userId: 'user_100', supervisorId: null });
        }
        return null;
      });
      await expect(
        service.create(
          {
            userId: 'user_100',
            entryDate: '2026-01-01',
            supervisorId: 'user_200',
          },
          'op',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should encrypt bank card on create', async () => {
      userRepo.findById.mockResolvedValue({
        id: 'user_100',
        userCode: 'zs',
        enabled: 'Y',
      });
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(null);
      employeeRepo.existsByEmployeeNo.mockResolvedValue(false);
      employeeRepo.findLastEmployeeNoByPrefix.mockResolvedValue(null);
      let passedData: any;
      employeeRepo.createEmployeeTx.mockImplementation((input) => {
        passedData = input.employeeData;
        return makeEmployee({ bankCardNo: input.employeeData.bankCardNo });
      });

      await service.create(
        {
          userId: 'user_100',
          entryDate: '2026-01-01',
          bankCardNo: '6222021234567890',
        },
        'op',
      );
      expect(passedData.bankCardNo).not.toBe('6222021234567890');
      // AES-256-GCM 每次随机 IV，断言可解密回原文
      expect(decryptBankCard(passedData.bankCardNo)).toBe('6222021234567890');
    });
  });

  describe('update', () => {
    it('should update employee successfully', async () => {
      employeeRepo.findByUserId.mockResolvedValue(makeEmployee());
      employeeRepo.updateEmployeeTx.mockResolvedValue(undefined);
      employeeRepo.findDetail.mockResolvedValue(makeEmployee());
      attachmentRepo.findByUserId.mockResolvedValue([]);
      employeeRepo.findSubordinates.mockResolvedValue([]);

      const result = await service.update(
        'user_100',
        { userId: 'user_100', positionCode: 'FRONTEND' },
        'op',
      );
      expect(employeeRepo.updateEmployeeTx).toHaveBeenCalled();
      expect(result.userId).toBe('user_100');
    });

    it('should handle architecture change on update', async () => {
      const emp = makeEmployee({ architectureId: 'arch_1' });
      employeeRepo.findByUserId.mockResolvedValue(emp);
      archRepo.findById.mockResolvedValue({ id: 'arch_2', name: '新架构' });
      employeeRepo.updateEmployeeTx.mockResolvedValue(undefined);
      employeeRepo.findDetail.mockResolvedValue(
        makeEmployee({ architectureId: 'arch_2' }),
      );
      attachmentRepo.findByUserId.mockResolvedValue([]);
      employeeRepo.findSubordinates.mockResolvedValue([]);

      await service.update(
        'user_100',
        { userId: 'user_100', architectureId: 'arch_2' },
        'op',
      );
      const input = employeeRepo.updateEmployeeTx.mock.calls[0][0];
      expect(input.architectureChanged).toBe(true);
      expect(input.fromArchitectureId).toBe('arch_1');
      expect(input.toArchitectureId).toBe('arch_2');
    });

    it('should throw conflict when version mismatch', async () => {
      employeeRepo.findByUserId.mockResolvedValue(makeEmployee({ version: 1 }));
      employeeRepo.updateEmployeeTx.mockRejectedValue(
        new ConflictException('数据已被其他操作修改'),
      );
      await expect(
        service.update(
          'user_100',
          { userId: 'user_100', status: 'active' },
          'op',
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('resign', () => {
    it('should handle resign correctly', async () => {
      employeeRepo.findByUserId.mockResolvedValue(makeEmployee());
      employeeRepo.resignTx.mockResolvedValue(undefined);
      employeeRepo.findDetail.mockResolvedValue(
        makeEmployee({
          status: EMPLOYEE_STATUS.RESIGNED,
          resignDate: '2026-06-30',
        }),
      );
      attachmentRepo.findByUserId.mockResolvedValue([]);
      employeeRepo.findSubordinates.mockResolvedValue([]);

      const result = await service.resign(
        'user_100',
        { reason: '个人原因' },
        'op',
      );
      expect(employeeRepo.resignTx).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user_100', remark: '个人原因' }),
      );
      expect(result.status).toBe(EMPLOYEE_STATUS.RESIGNED);
    });

    it('should throw when already resigned', async () => {
      employeeRepo.findByUserId.mockResolvedValue(
        makeEmployee({ status: EMPLOYEE_STATUS.RESIGNED }),
      );
      await expect(service.resign('user_100', {}, 'op')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('delete & restore', () => {
    it('should handle delete correctly', async () => {
      employeeRepo.findByUserId.mockResolvedValue(makeEmployee());
      employeeRepo.deleteEmployeeTx.mockResolvedValue(undefined);
      await service.delete('user_100', 'op');
      expect(employeeRepo.deleteEmployeeTx).toHaveBeenCalled();
    });

    it('should handle restore correctly', async () => {
      employeeRepo.findByUserIdIncludeDeleted.mockResolvedValue(
        makeEmployee({ isDeleted: 1 }),
      );
      employeeRepo.restoreEmployeeTx.mockResolvedValue(undefined);
      employeeRepo.findDetail.mockResolvedValue(makeEmployee({ isDeleted: 0 }));
      attachmentRepo.findByUserId.mockResolvedValue([]);
      employeeRepo.findSubordinates.mockResolvedValue([]);

      const result = await service.restore('user_100', 'op');
      expect(employeeRepo.restoreEmployeeTx).toHaveBeenCalled();
      expect(result.userId).toBe('user_100');
    });
  });

  describe('findList & findDetail', () => {
    it('should return list with pagination', async () => {
      employeeRepo.findList.mockResolvedValue({
        list: [makeEmployee()],
        total: 1,
        page: 1,
        pageSize: 10,
      });
      quickCode.findByGroupValue.mockResolvedValue([
        { value: 'BACKEND', label: '后端开发' },
      ]);

      const res = await service.findList({ page: 1, pageSize: 10 });
      expect(res.total).toBe(1);
      expect(res.list[0].positionLabel).toBe('后端开发');
      expect(res.list[0].statusLabel).toBe('在职');
    });

    it('should return detail with attachments', async () => {
      employeeRepo.findDetail.mockResolvedValue(
        makeEmployee({ bankCardNo: null }),
      );
      attachmentRepo.findByUserId.mockResolvedValue([
        {
          id: 'att_1',
          userId: 'user_100',
          category: 'id_card',
          categoryLabel: '身份证',
          fileId: 'file_1',
          fileName: 'id.png',
          fileSize: 1024,
          mimeType: 'image/png',
          description: null,
          isRequired: 1,
          gmtCreate: new Date(),
        },
      ]);
      employeeRepo.findSubordinates.mockResolvedValue([]);
      quickCode.findByGroupValue.mockResolvedValue([]);

      const result = await service.findDetail('user_100');
      expect(result.attachments.length).toBe(1);
      expect(result.attachments[0].fileUrl).toBe(
        '/api/file/perm-stream/file_1',
      );
      expect(result.subordinates).toEqual([]);
    });

    it('should mask bank card in detail', async () => {
      const encrypted = encryptBankCard('6222021234567890');
      employeeRepo.findDetail.mockResolvedValue(
        makeEmployee({ bankCardNo: encrypted }),
      );
      attachmentRepo.findByUserId.mockResolvedValue([]);
      employeeRepo.findSubordinates.mockResolvedValue([]);
      quickCode.findByGroupValue.mockResolvedValue([]);

      const result = await service.findDetail('user_100');
      expect(result.bankCardMasked).toBe('****7890');
    });
  });
});
