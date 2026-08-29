// src/modules/employee/employee.repository.ts
import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, DeepPartial } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { EmployeeAttachment } from './entities/employee-attachment.entity';
import { EmployeeLog } from './entities/employee-log.entity';
import { ArchitectureUser } from '@app/modules/architecture/entities/architecture-user.entity';
import { QueryEmployeeDto } from './employee.dto';

/** 创建员工事务入参 */
export interface CreateEmployeeTxInput {
  employeeData: DeepPartial<Employee>;
  architectureId: string | null;
  log: DeepPartial<EmployeeLog> | null;
}

/** 更新员工事务入参 */
export interface UpdateEmployeeTxInput {
  userId: string;
  data: DeepPartial<Employee>;
  /** 当前版本号（乐观锁条件） */
  version: number;
  /** 架构是否变更（触发旧架构移除 / 新架构登记） */
  architectureChanged: boolean;
  fromArchitectureId: string | null;
  toArchitectureId: string | null;
  /** status 变更为 resigned（清空所有架构成员 + 下级上级置空） */
  statusToResigned: boolean;
  operatorId: string;
  log: DeepPartial<EmployeeLog>;
}

/** 员工离职事务入参 */
export interface ResignTxInput {
  userId: string;
  resignDate: string;
  operatorId: string;
  remark: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

/** 删除/恢复员工事务入参 */
export interface DeleteRestoreTxInput {
  userId: string;
  operatorId: string;
  /** 恢复时重新登记的架构ID */
  architectureId?: string | null;
  log: DeepPartial<EmployeeLog>;
}

/**
 * 员工仓储层：封装 Employee / EmployeeAttachment / EmployeeLog 的数据访问，
 * 以及跨表事务（创建/更新/离职/删除/恢复）。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class EmployeeRepository {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(EmployeeAttachment)
    private readonly attachmentRepo: Repository<EmployeeAttachment>,
    @InjectRepository(EmployeeLog)
    private readonly logRepo: Repository<EmployeeLog>,
    private readonly dataSource: DataSource,
  ) {}

  // ============================================================
  // 查询
  // ============================================================

  /** 主键查询（排除已删除） */
  findByUserId(userId: string): Promise<Employee | null> {
    return this.employeeRepo.findOne({ where: { userId, isDeleted: 0 } });
  }

  /** 主键查询（含已删除，用于恢复校验） */
  findByUserIdIncludeDeleted(userId: string): Promise<Employee | null> {
    return this.employeeRepo.findOneBy({ userId });
  }

  /** 工号查询（排除已删除） */
  findByEmployeeNo(employeeNo: string): Promise<Employee | null> {
    return this.employeeRepo.findOne({
      where: { employeeNo, isDeleted: 0 },
    });
  }

  /** 工号存在校验（可排除指定用户，用于更新场景） */
  async existsByEmployeeNo(
    employeeNo: string,
    excludeUserId?: string,
  ): Promise<boolean> {
    const qb = this.employeeRepo
      .createQueryBuilder('e')
      .where('e.employeeNo = :employeeNo', { employeeNo })
      .andWhere('e.isDeleted = 0');
    if (excludeUserId) {
      qb.andWhere('e.userId != :excludeUserId', { excludeUserId });
    }
    return (await qb.getOne()) !== null;
  }

  /** 前缀内最大工号（工号生成用） */
  async findLastEmployeeNoByPrefix(prefix: string): Promise<string | null> {
    const row = await this.employeeRepo
      .createQueryBuilder('e')
      .select('e.employeeNo', 'employeeNo')
      .where('e.employeeNo LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('e.employeeNo', 'DESC')
      .getRawOne<{ employeeNo: string }>();
    return row?.employeeNo ?? null;
  }

  /** 分页列表：LEFT JOIN user / architecture / supervisor */
  async findList(
    query: QueryEmployeeDto,
  ): Promise<{ list: Employee[]; total: number; page: number; pageSize: number }> {
    const {
      keyword,
      architectureId,
      status,
      positionCode,
      entryDateStart,
      entryDateEnd,
      page = 1,
      pageSize = 10,
      sortBy,
      sortOrder,
    } = query;

    const qb = this.employeeRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.user', 'user')
      .leftJoinAndSelect('e.architecture', 'architecture')
      .leftJoinAndSelect('e.supervisor', 'supervisor')
      .where('e.isDeleted = :isDeleted', { isDeleted: 0 });

    if (keyword) {
      qb.andWhere(
        `(e.employeeNo LIKE :kw OR user.name LIKE :kw OR user.userCode LIKE :kw OR user.mobile LIKE :kw)`,
        { kw: `%${keyword}%` },
      );
    }
    if (architectureId) {
      qb.andWhere('e.architectureId = :architectureId', { architectureId });
    }
    if (status) {
      qb.andWhere('e.status = :status', { status });
    }
    if (positionCode) {
      qb.andWhere('e.positionCode = :positionCode', { positionCode });
    }
    if (entryDateStart) {
      qb.andWhere('e.entryDate >= :entryDateStart', { entryDateStart });
    }
    if (entryDateEnd) {
      qb.andWhere('e.entryDate <= :entryDateEnd', { entryDateEnd });
    }

    const sortColumns: Record<string, string> = {
      entryDate: 'e.entryDate',
      gmtModified: 'e.gmtModified',
      employeeNo: 'e.employeeNo',
    };
    const sortCol = sortColumns[sortBy ?? ''] ?? 'e.gmtModified';
    const dir = sortOrder === 'asc' ? 'ASC' : 'DESC';
    qb.orderBy(sortCol, dir);

    const [list, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list, total, page, pageSize };
  }

  /** 详情查询：完整关联 */
  findDetail(userId: string): Promise<Employee | null> {
    return this.employeeRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.user', 'user')
      .leftJoinAndSelect('e.architecture', 'architecture')
      .leftJoinAndSelect('e.supervisor', 'supervisor')
      .where('e.userId = :userId', { userId })
      .andWhere('e.isDeleted = :isDeleted', { isDeleted: 0 })
      .getOne();
  }

  /** 查询下级员工列表（join user 信息，供详情组装） */
  findSubordinates(userId: string): Promise<Employee[]> {
    return this.employeeRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.user', 'user')
      .leftJoinAndSelect('e.architecture', 'architecture')
      .where('e.supervisorId = :supervisorId', { supervisorId: userId })
      .andWhere('e.isDeleted = :isDeleted', { isDeleted: 0 })
      .orderBy('e.entryDate', 'ASC')
      .getMany();
  }

  /** 获取上级链（从当前员工向上逐级，用于展示/调试） */
  async findSupervisorChain(userId: string): Promise<Employee[]> {
    const chain: Employee[] = [];
    const visited = new Set<string>();
    let current = userId;
    while (current) {
      if (visited.has(current)) break; // 异常数据保护
      visited.add(current);
      const emp = await this.findByUserId(current);
      if (!emp || !emp.supervisorId) break;
      const sup = await this.findByUserId(emp.supervisorId);
      if (!sup) break;
      chain.push(sup);
      current = sup.userId;
    }
    return chain;
  }

  // ============================================================
  // 单表写
  // ============================================================

  save(employee: Employee): Promise<Employee> {
    return this.employeeRepo.save(employee);
  }

  /** 逻辑删除 */
  async softDelete(userId: string, modifier?: string): Promise<void> {
    await this.employeeRepo.update(
      { userId },
      { isDeleted: 1, modifier: modifier ?? null },
    );
  }

  /**
   * 乐观锁更新：WHERE user_id = ? AND version = ?。
   * 影响行数为 0 时返回 false（并发冲突），由 Service 抛异常。
   */
  async updateWithVersion(
    userId: string,
    data: DeepPartial<Employee>,
    version: number,
  ): Promise<boolean> {
    const result = await this.employeeRepo.update(
      { userId, version },
      { ...data, version: version + 1 },
    );
    return (result.affected ?? 0) > 0;
  }

  // ============================================================
  // 跨表事务
  // ============================================================

  /** 创建员工事务：插员工 + 登记架构成员 + 操作日志 */
  async createEmployeeTx(input: CreateEmployeeTxInput): Promise<Employee> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const employee = queryRunner.manager.create(
        Employee,
        input.employeeData,
      );
      const saved = await queryRunner.manager.save(employee);

      if (input.architectureId) {
        await this.syncArchitectureMember(
          queryRunner.manager,
          null,
          input.architectureId,
          saved.userId,
        );
      }
      if (input.log) {
        await queryRunner.manager.save(
          queryRunner.manager.create(EmployeeLog, input.log),
        );
      }

      await queryRunner.commitTransaction();
      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 更新员工事务：乐观锁更新 + 架构同步 + 离职副作用 + 操作日志 */
  async updateEmployeeTx(input: UpdateEmployeeTxInput): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // 1. 乐观锁更新
      const result = await queryRunner.manager.update(
        Employee,
        { userId: input.userId, version: input.version },
        {
          ...input.data,
          version: input.version + 1,
          modifier: input.operatorId,
        },
      );
      if ((result.affected ?? 0) === 0) {
        throw new ConflictException('数据已被其他操作修改，请刷新后重试');
      }

      // 2. 状态变为离职：清空所有架构成员 + 下级上级置空
      if (input.statusToResigned) {
        await queryRunner.manager.delete(ArchitectureUser, {
          userId: input.userId,
        });
        await queryRunner.manager.update(
          Employee,
          { supervisorId: input.userId },
          { supervisorId: null },
        );
      } else if (input.architectureChanged) {
        await this.syncArchitectureMember(
          queryRunner.manager,
          input.fromArchitectureId,
          input.toArchitectureId,
          input.userId,
        );
      }

      // 3. 操作日志
      await queryRunner.manager.save(
        queryRunner.manager.create(EmployeeLog, input.log),
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 员工离职事务：状态置离职 + 清架构 + 下级置空 + 日志 */
  async resignTx(input: ResignTxInput): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.update(
        Employee,
        { userId: input.userId },
        {
          status: 'resigned',
          resignDate: input.resignDate,
          modifier: input.operatorId,
        },
      );
      // version 手动 +1
      await queryRunner.manager.query(
        'UPDATE employee SET version = version + 1 WHERE user_id = ?',
        [input.userId],
      );
      // 从所有架构中移除
      await queryRunner.manager.delete(ArchitectureUser, {
        userId: input.userId,
      });
      // 所有下级上级置空
      await queryRunner.manager.update(
        Employee,
        { supervisorId: input.userId },
        { supervisorId: null },
      );
      // 日志
      await queryRunner.manager.save(
        queryRunner.manager.create(EmployeeLog, {
          userId: input.userId,
          operatorId: input.operatorId,
          action: 'resign',
          actionLabel: '员工离职',
          remark: input.remark,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        }),
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 删除员工事务：软删员工 + 软删附件 + 清架构 + 日志 */
  async deleteEmployeeTx(input: DeleteRestoreTxInput): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.update(
        Employee,
        { userId: input.userId },
        { isDeleted: 1, modifier: input.operatorId },
      );
      await queryRunner.manager.update(
        EmployeeAttachment,
        { userId: input.userId, isDeleted: 0 },
        { isDeleted: 1, modifier: input.operatorId },
      );
      await queryRunner.manager.delete(ArchitectureUser, {
        userId: input.userId,
      });
      await queryRunner.manager.save(
        queryRunner.manager.create(EmployeeLog, input.log),
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 恢复员工事务：恢复状态 + 恢复架构 + version +1 + 日志 */
  async restoreEmployeeTx(input: DeleteRestoreTxInput): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.update(
        Employee,
        { userId: input.userId },
        { isDeleted: 0, modifier: input.operatorId },
      );
      await queryRunner.manager.query(
        'UPDATE employee SET version = version + 1 WHERE user_id = ?',
        [input.userId],
      );
      if (input.architectureId) {
        await this.syncArchitectureMember(
          queryRunner.manager,
          null,
          input.architectureId,
          input.userId,
        );
      }
      await queryRunner.manager.save(
        queryRunner.manager.create(EmployeeLog, input.log),
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 架构成员增量同步：移除旧架构成员 + 登记新架构成员（去重） */
  private async syncArchitectureMember(
    manager: import('typeorm').EntityManager,
    fromArchitectureId: string | null,
    toArchitectureId: string | null,
    userId: string,
  ): Promise<void> {
    if (fromArchitectureId) {
      await manager.delete(ArchitectureUser, {
        architectureId: fromArchitectureId,
        userId,
      });
    }
    if (toArchitectureId) {
      const existing = await manager.findOne(ArchitectureUser, {
        where: { architectureId: toArchitectureId, userId },
      });
      if (!existing) {
        await manager.save(
          manager.create(ArchitectureUser, {
            architectureId: toArchitectureId,
            userId,
            role: 'member',
            enabled: 'Y',
          }),
        );
      }
    }
  }

  // ============================================================
  // 附件 / 日志数据访问（供子 Service 复用）
  // ============================================================

  findAttachmentById(id: string): Promise<EmployeeAttachment | null> {
    return this.attachmentRepo.findOne({ where: { id, isDeleted: 0 } });
  }

  findAttachmentsByUserId(userId: string): Promise<EmployeeAttachment[]> {
    return this.attachmentRepo.find({
      where: { userId, isDeleted: 0 },
      order: { sortOrder: 'ASC', gmtCreate: 'ASC' },
    });
  }

  saveAttachment(attachment: EmployeeAttachment): Promise<EmployeeAttachment> {
    return this.attachmentRepo.save(attachment);
  }

  saveLog(log: EmployeeLog): Promise<EmployeeLog> {
    return this.logRepo.save(log);
  }
}
