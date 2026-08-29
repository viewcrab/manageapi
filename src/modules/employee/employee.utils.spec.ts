// src/modules/employee/employee.utils.spec.ts
import {
  generateEmployeeNo,
  maskBankCard,
  maskPhone,
  encryptBankCard,
  decryptBankCard,
  checkCycle,
  getStatusLabel,
  getCategoryLabel,
  getActionLabel,
} from './employee.utils';
import { EMPLOYEE_NO_PREFIX } from './employee.constants';

describe('generateEmployeeNo', () => {
  it('should return correct format', async () => {
    const yy = new Date().getFullYear().toString().slice(2);
    const repo = {
      findLastEmployeeNoByPrefix: jest.fn().mockResolvedValue(null),
    } as any;
    const no = await generateEmployeeNo(repo);
    expect(no).toMatch(new RegExp(`^${EMPLOYEE_NO_PREFIX}${yy}\\d{6}$`));
    expect(no).toBe(`${EMPLOYEE_NO_PREFIX}${yy}000001`);
  });

  it('should increment based on last employee no', async () => {
    const yy = new Date().getFullYear().toString().slice(2);
    const repo = {
      findLastEmployeeNoByPrefix: jest
        .fn()
        .mockResolvedValue(`${EMPLOYEE_NO_PREFIX}${yy}000042`),
    } as any;
    const no = await generateEmployeeNo(repo);
    expect(no).toBe(`${EMPLOYEE_NO_PREFIX}${yy}000043`);
  });
});

describe('maskBankCard', () => {
  it('should mask correctly keeping last 4', () => {
    expect(maskBankCard('6222021234567890')).toBe('****7890');
  });

  it('should handle short card', () => {
    expect(maskBankCard('1234')).toBe('1234');
    expect(maskBankCard('')).toBe('');
  });
});

describe('maskPhone', () => {
  it('should mask correctly keeping first 3 and last 4', () => {
    expect(maskPhone('01088886666')).toBe('010****6666');
    expect(maskPhone('13800138000')).toBe('138****8000');
  });

  it('should handle short phone', () => {
    expect(maskPhone('1234567')).toBe('1234567');
    expect(maskPhone('')).toBe('');
  });
});

describe('bank card encryption', () => {
  it('should encrypt and decrypt', () => {
    const encrypted = encryptBankCard('6222021234567890');
    expect(encrypted).not.toBe('6222021234567890');
    expect(encrypted).toContain(':');
    expect(decryptBankCard(encrypted)).toBe('6222021234567890');
  });
});

describe('checkCycle', () => {
  it('should detect direct self-supervisor', async () => {
    const repo = { findByUserId: jest.fn() } as any;
    expect(await checkCycle('user_1', 'user_1', repo)).toBe(true);
  });

  it('should detect indirect cycle', async () => {
    const repo = {
      findByUserId: jest.fn((id: string) => {
        if (id === 'user_2')
          return { userId: 'user_2', supervisorId: 'user_3' };
        if (id === 'user_3')
          return { userId: 'user_3', supervisorId: 'user_1' };
        return null;
      }),
    } as any;
    expect(await checkCycle('user_1', 'user_2', repo)).toBe(true);
  });

  it('should return false for acyclic chain', async () => {
    const repo = {
      findByUserId: jest.fn((id: string) => {
        if (id === 'user_2')
          return { userId: 'user_2', supervisorId: 'user_3' };
        if (id === 'user_3') return { userId: 'user_3', supervisorId: null };
        return null;
      }),
    } as any;
    expect(await checkCycle('user_1', 'user_2', repo)).toBe(false);
  });
});

describe('label converters', () => {
  it('getStatusLabel should return correct label', () => {
    expect(getStatusLabel('probation')).toBe('试用期');
    expect(getStatusLabel('active')).toBe('在职');
    expect(getStatusLabel('resigned')).toBe('离职');
    expect(getStatusLabel('unknown')).toBe('unknown');
  });

  it('getCategoryLabel should return correct label', () => {
    expect(getCategoryLabel('id_card')).toBe('身份证');
    expect(getCategoryLabel('bank_card')).toBe('银行卡');
  });

  it('getActionLabel should return correct label', () => {
    expect(getActionLabel('create')).toBe('创建员工');
    expect(getActionLabel('attachment_upload')).toBe('上传附件');
  });
});
