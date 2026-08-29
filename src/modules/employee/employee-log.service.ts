// src/modules/employee/employee-log.service.ts
import { Injectable } from '@nestjs/common';
import { EmployeeLog } from './entities/employee-log.entity';
import { EmployeeLogVo } from './vo/employee.vo';
import { getActionLabel } from './employee.utils';
import { EmployeeLogRepository } from './employee-log.repository';

/**
 * 员工操作日志服务：保存日志 + 分页查询（按员工 / 按操作人）。
 */
@Injectable()
export class EmployeeLogService {
  constructor(private readonly logRepository: EmployeeLogRepository) {}

  /** 保存操作日志 */
  saveLog(
    userId: string,
    operatorId: string,
    action: string,
    beforeData?: object | null,
    afterData?: object | null,
    remark?: string | null,
  ): Promise<EmployeeLog> {
    return this.logRepository.save(
      this.logRepository.create({
        userId,
        operatorId,
        action,
        actionLabel: getActionLabel(action),
        beforeData: beforeData ?? null,
        afterData: afterData ?? null,
        remark: remark ?? null,
      }),
    );
  }

  /** 员工操作历史 */
  async findByEmployee(userId: string, page: number, pageSize: number) {
    const res = await this.logRepository.findByUserId(userId, page, pageSize);
    return { ...res, list: res.list.map((l) => this.toVo(l)) };
  }

  /** 操作人记录 */
  async findByOperator(operatorId: string, page: number, pageSize: number) {
    const res = await this.logRepository.findByOperator(
      operatorId,
      page,
      pageSize,
    );
    return { ...res, list: res.list.map((l) => this.toVo(l)) };
  }

  private toVo(log: EmployeeLog): EmployeeLogVo {
    return {
      id: log.id,
      userId: log.userId,
      operatorId: log.operatorId,
      action: log.action,
      actionLabel: log.actionLabel,
      beforeData: log.beforeData,
      afterData: log.afterData,
      remark: log.remark,
      gmtCreate: log.gmtCreate,
    };
  }
}
