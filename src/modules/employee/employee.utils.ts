// src/modules/employee/employee.utils.ts
import * as crypto from 'crypto';
import {
  EMPLOYEE_NO_PREFIX,
  EMPLOYEE_STATUS_LABEL,
  ATTACHMENT_CATEGORY_LABEL,
  EMPLOYEE_ACTION_LABEL,
} from './employee.constants';
import type { EmployeeRepository } from './employee.repository';

/**
 * AES-256-GCM 银行卡加解密。
 * 密钥由环境变量 EMPLOYEE_BANK_CARD_KEY 派生（sha256 得到 32 字节），
 * 密文格式：`iv.base64:authTag.base64:ciphertext.base64`。
 */
const BANK_CARD_KEY = crypto
  .createHash('sha256')
  .update(process.env.EMPLOYEE_BANK_CARD_KEY || 'itv-employee-bank-card-key')
  .digest();

/** AES-256-GCM 加密银行卡号 */
export function encryptBankCard(cardNo: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', BANK_CARD_KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(cardNo, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    iv.toString('base64'),
    authTag.toString('base64'),
    encrypted.toString('base64'),
  ].join(':');
}

/** AES-256-GCM 解密银行卡号 */
export function decryptBankCard(encrypted: string): string {
  const [ivB64, tagB64, dataB64] = encrypted.split(':');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    BANK_CARD_KEY,
    Buffer.from(ivB64, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

/** 银行卡脱敏：只保留后4位，如 ****1234 */
export function maskBankCard(cardNo: string): string {
  if (!cardNo) return '';
  if (cardNo.length <= 4) return cardNo;
  return `****${cardNo.slice(-4)}`;
}

/** 手机号/电话脱敏：保留前3后4，如 010****6666 */
export function maskPhone(phone: string): string {
  if (!phone) return '';
  if (phone.length <= 7) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

/**
 * 生成工号：EMP + 年份后2位 + 6位流水号（如 EMP26000001）。
 * 以现有最大工号 +1 得到流水，由调用方处理并发冲突重试。
 */
export async function generateEmployeeNo(
  repository: EmployeeRepository,
): Promise<string> {
  const yy = new Date().getFullYear().toString().slice(2);
  const prefix = `${EMPLOYEE_NO_PREFIX}${yy}`;
  const last = await repository.findLastEmployeeNoByPrefix(prefix);
  const seq = last ? parseInt(last.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(seq).padStart(6, '0')}`;
}

/**
 * 循环上级检测：将 userId 的上级设为 supervisorId 后是否成环。
 * 返回 true 表示会成环（supervisorId 直接/间接指向 userId 自身）。
 */
export async function checkCycle(
  userId: string,
  supervisorId: string,
  repository: EmployeeRepository,
): Promise<boolean> {
  let current: string | null = supervisorId;
  const visited = new Set<string>();
  while (current) {
    if (current === userId) return true;
    if (visited.has(current)) return false; // 异常数据保护
    visited.add(current);
    const emp = await repository.findByUserId(current);
    if (!emp) return false;
    current = emp.supervisorId ?? null;
  }
  return false;
}

/** 状态转中文 */
export function getStatusLabel(status: string): string {
  return EMPLOYEE_STATUS_LABEL[status] ?? status;
}

/** 附件分类转中文 */
export function getCategoryLabel(category: string): string {
  return ATTACHMENT_CATEGORY_LABEL[category] ?? category;
}

/** 操作类型转中文 */
export function getActionLabel(action: string): string {
  return EMPLOYEE_ACTION_LABEL[action] ?? action;
}
