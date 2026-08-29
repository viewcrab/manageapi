// src/modules/employee/employee-log.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { EmployeeLog } from './entities/employee-log.entity';

/**
 * 员工操作日志仓储层：封装 EmployeeLog 的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class EmployeeLogRepository {
  constructor(
    @InjectRepository(EmployeeLog)
    private readonly repo: Repository<EmployeeLog>,
  ) {}

  create(partial: DeepPartial<EmployeeLog>): EmployeeLog {
    return this.repo.create(partial);
  }

  save(log: EmployeeLog): Promise<EmployeeLog> {
    return this.repo.save(log);
  }

  /** 分页查询员工日志 */
  async findByUserId(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<{
    list: EmployeeLog[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const [list, total] = await this.repo.findAndCount({
      where: { userId, isDeleted: 0 },
      order: { gmtCreate: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { list, total, page, pageSize };
  }

  /** 按操作人查询 */
  async findByOperator(
    operatorId: string,
    page: number,
    pageSize: number,
  ): Promise<{
    list: EmployeeLog[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const [list, total] = await this.repo.findAndCount({
      where: { operatorId, isDeleted: 0 },
      order: { gmtCreate: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { list, total, page, pageSize };
  }
}
