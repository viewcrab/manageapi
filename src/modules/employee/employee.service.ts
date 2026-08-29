// src/modules/employee/employee.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { EmployeeAttachment } from './entities/employee-attachment.entity';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  ResignEmployeeDto,
  QueryEmployeeDto,
} from './employee.dto';
import {
  EmployeeVo,
  EmployeeDetailVo,
  EmployeeAttachmentVo,
  EmployeeLogVo,
  CheckUserVo,
} from './vo/employee.vo';
import { EMPLOYEE_STATUS, EMPLOYEE_ACTION } from './employee.constants';
import {
  generateEmployeeNo,
  encryptBankCard,
  decryptBankCard,
  maskBankCard,
  maskPhone,
  checkCycle,
  getStatusLabel,
  getActionLabel,
} from './employee.utils';
import { EmployeeRepository } from './employee.repository';
import { EmployeeAttachmentRepository } from './employee-attachment.repository';
import { EmployeeLogRepository } from './employee-log.repository';
import { UserRepository } from '@app/modules/user/user.repository';
import { ArchitectureRepository } from '@app/modules/architecture/architecture.repository';
import { QuickCodeCacheService } from '@app/modules/quickCode/quickCode.cache.service';

/** 工号生成冲突重试次数 */
const EMPLOYEE_NO_RETRY = 3;

@Injectable()
export class EmployeeService {
  constructor(
    private readonly employeeRepository: EmployeeRepository,
    private readonly employeeAttachmentRepository: EmployeeAttachmentRepository,
    private readonly employeeLogRepository: EmployeeLogRepository,
    private readonly userRepository: UserRepository,
    private readonly architectureRepository: ArchitectureRepository,
    private readonly quickCodeCacheService: QuickCodeCacheService,
  ) {}

  // ============================================================
  // 创建员工
  // ============================================================
  async create(
    dto: CreateEmployeeDto,
    operatorId: string,
  ): Promise<EmployeeVo> {
    // 1. 校验用户存在且启用
    const user = await this.userRepository.findById(dto.userId);
    if (!user || user.enabled !== 'Y') {
      throw new NotFoundException('用户不存在或已禁用');
    }

    // 2. 校验该用户是否已是员工
    const existing = await this.employeeRepository.findByUserIdIncludeDeleted(
      dto.userId,
    );
    if (existing) {
      throw new ConflictException('该用户已是员工');
    }

    // 3. 工号：未传自动生成（最多重试3次），已传校验唯一
    let employeeNo = dto.employeeNo;
    if (!employeeNo) {
      employeeNo = await this.generateEmployeeNoWithRetry();
    } else if (await this.employeeRepository.existsByEmployeeNo(employeeNo)) {
      throw new ConflictException('工号已存在');
    }

    // 4. 架构校验
    const architectureId = dto.architectureId ?? null;
    if (architectureId) {
      const arch = await this.architectureRepository.findById(architectureId);
      if (!arch) {
        throw new NotFoundException('架构不存在');
      }
    }

    // 5. 上级校验（存在 + 在职 + 无循环 + 非自己）
    if (dto.supervisorId) {
      await this.validateSupervisor(dto.userId, dto.supervisorId);
    }

    // 6. 银行卡号 AES-256-GCM 加密
    const bankCardEncrypted = dto.bankCardNo
      ? encryptBankCard(dto.bankCardNo)
      : null;

    const saved = await this.employeeRepository.createEmployeeTx({
      employeeData: {
        userId: dto.userId,
        employeeNo,
        entryDate: dto.entryDate,
        positionCode: dto.positionCode ?? null,
        positionLevelCode: dto.positionLevelCode ?? null,
        status: EMPLOYEE_STATUS.PROBATION,
        architectureId,
        supervisorId: dto.supervisorId ?? null,
        workPhone: dto.workPhone ?? null,
        workEmail: dto.workEmail ?? null,
        bankCardNo: bankCardEncrypted,
        bankName: dto.bankName ?? null,
        bankBranch: dto.bankBranch ?? null,
        bankAccountName: dto.bankAccountName ?? null,
        bankProvince: dto.bankProvince ?? null,
        bankCity: dto.bankCity ?? null,
        emergencyContact: dto.emergencyContact ?? null,
        emergencyPhone: dto.emergencyPhone ?? null,
        emergencyRelation: dto.emergencyRelation ?? null,
        creator: operatorId,
        modifier: operatorId,
        isDeleted: 0,
      },
      architectureId,
      log: {
        userId: dto.userId,
        operatorId,
        action: EMPLOYEE_ACTION.CREATE,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.CREATE),
        afterData: { employeeNo, entryDate: dto.entryDate },
      },
    });

    const positionLabels = await this.buildPositionLabels([saved.positionCode]);
    return this.toVo(saved, positionLabels);
  }

  // ============================================================
  // 更新员工
  // ============================================================
  async update(
    userId: string,
    dto: UpdateEmployeeDto,
    operatorId: string,
  ): Promise<EmployeeDetailVo> {
    const emp = await this.employeeRepository.findByUserId(userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }

    // 工号唯一性（变更时）
    if (dto.employeeNo && dto.employeeNo !== emp.employeeNo) {
      if (
        await this.employeeRepository.existsByEmployeeNo(dto.employeeNo, userId)
      ) {
        throw new ConflictException('工号已存在');
      }
    }

    // 架构变更
    let architectureChanged = false;
    let toArchitectureId = emp.architectureId;
    if (
      dto.architectureId !== undefined &&
      dto.architectureId !== emp.architectureId
    ) {
      architectureChanged = true;
      if (dto.architectureId) {
        const arch = await this.architectureRepository.findById(
          dto.architectureId,
        );
        if (!arch) {
          throw new NotFoundException('架构不存在');
        }
      }
      toArchitectureId = dto.architectureId || null;
    }

    // 上级变更
    if (
      dto.supervisorId !== undefined &&
      dto.supervisorId !== emp.supervisorId
    ) {
      if (dto.supervisorId) {
        await this.validateSupervisor(userId, dto.supervisorId);
      }
    }

    // 状态变更为离职：自动补齐离职日期，清空架构
    const statusToResigned =
      dto.status === EMPLOYEE_STATUS.RESIGNED &&
      emp.status !== EMPLOYEE_STATUS.RESIGNED;
    let resignDate = dto.resignDate ?? emp.resignDate;
    if (statusToResigned && !resignDate) {
      resignDate = this.today();
    }

    // 银行卡号加密
    const bankCardEncrypted = dto.bankCardNo
      ? encryptBankCard(dto.bankCardNo)
      : undefined;

    const data: DeepPartial<Employee> = {
      employeeNo: dto.employeeNo ?? emp.employeeNo,
      entryDate: dto.entryDate ?? emp.entryDate,
      status: dto.status ?? emp.status,
      resignDate,
      positionCode:
        dto.positionCode !== undefined ? dto.positionCode : emp.positionCode,
      positionLevelCode:
        dto.positionLevelCode !== undefined
          ? dto.positionLevelCode
          : emp.positionLevelCode,
      architectureId: toArchitectureId,
      supervisorId:
        dto.supervisorId !== undefined
          ? dto.supervisorId || null
          : emp.supervisorId,
      workPhone: dto.workPhone !== undefined ? dto.workPhone : emp.workPhone,
      workEmail: dto.workEmail !== undefined ? dto.workEmail : emp.workEmail,
      bankCardNo:
        bankCardEncrypted !== undefined ? bankCardEncrypted : emp.bankCardNo,
      bankName: dto.bankName !== undefined ? dto.bankName : emp.bankName,
      bankBranch:
        dto.bankBranch !== undefined ? dto.bankBranch : emp.bankBranch,
      bankAccountName:
        dto.bankAccountName !== undefined
          ? dto.bankAccountName
          : emp.bankAccountName,
      bankProvince:
        dto.bankProvince !== undefined ? dto.bankProvince : emp.bankProvince,
      bankCity: dto.bankCity !== undefined ? dto.bankCity : emp.bankCity,
    };

    await this.employeeRepository.updateEmployeeTx({
      userId,
      data,
      version: emp.version,
      architectureChanged,
      fromArchitectureId: emp.architectureId,
      toArchitectureId: statusToResigned ? null : toArchitectureId,
      statusToResigned,
      operatorId,
      log: {
        userId,
        operatorId,
        action: EMPLOYEE_ACTION.UPDATE,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.UPDATE),
        beforeData: {
          employeeNo: emp.employeeNo,
          status: emp.status,
          architectureId: emp.architectureId,
          supervisorId: emp.supervisorId,
        },
        afterData: {
          employeeNo: data.employeeNo,
          status: data.status,
          architectureId: data.architectureId,
          supervisorId: data.supervisorId,
        },
      },
    });

    return this.findDetail(userId);
  }

  // ============================================================
  // 员工离职
  // ============================================================
  async resign(
    userId: string,
    dto: ResignEmployeeDto,
    operatorId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<EmployeeDetailVo> {
    const emp = await this.employeeRepository.findByUserId(userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }
    if (emp.status === EMPLOYEE_STATUS.RESIGNED) {
      throw new BadRequestException('该员工已离职');
    }

    await this.employeeRepository.resignTx({
      userId,
      resignDate: this.today(),
      operatorId,
      remark: dto.reason ?? null,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
    });

    return this.findDetail(userId);
  }

  // ============================================================
  // 逻辑删除 / 恢复
  // ============================================================
  async delete(userId: string, operatorId: string): Promise<void> {
    const emp = await this.employeeRepository.findByUserId(userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }
    await this.employeeRepository.deleteEmployeeTx({
      userId,
      operatorId,
      log: {
        userId,
        operatorId,
        action: EMPLOYEE_ACTION.DELETE,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.DELETE),
      },
    });
  }

  async restore(userId: string, operatorId: string): Promise<EmployeeDetailVo> {
    const emp =
      await this.employeeRepository.findByUserIdIncludeDeleted(userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }
    if (emp.isDeleted !== 1) {
      throw new BadRequestException('该员工未删除');
    }
    await this.employeeRepository.restoreEmployeeTx({
      userId,
      operatorId,
      architectureId: emp.architectureId,
      log: {
        userId,
        operatorId,
        action: EMPLOYEE_ACTION.RESTORE,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.RESTORE),
      },
    });
    return this.findDetail(userId);
  }

  // ============================================================
  // 列表 / 详情
  // ============================================================
  async findList(query: QueryEmployeeDto) {
    const { list, total, page, pageSize } =
      await this.employeeRepository.findList(query);
    const positionLabels = await this.buildPositionLabels(
      list.map((e) => e.positionCode),
    );
    const items = list.map((e) => this.toVo(e, positionLabels));
    return { list: items, total, page, pageSize };
  }

  async findDetail(userId: string): Promise<EmployeeDetailVo> {
    const emp = await this.employeeRepository.findDetail(userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }

    const positionLabels = await this.buildPositionLabels([emp.positionCode]);
    const levelLabels = await this.buildLevelLabels([emp.positionLevelCode]);
    const base = this.toVo(emp, positionLabels);

    const attachments =
      await this.employeeAttachmentRepository.findByUserId(userId);
    const subordinates = await this.employeeRepository.findSubordinates(userId);
    const subordinateVos = await this.buildSubordinateVos(subordinates);

    return {
      ...base,
      resignDate: emp.resignDate,
      positionLevelCode: emp.positionLevelCode,
      positionLevelLabel: levelLabels.get(emp.positionLevelCode ?? '') ?? null,
      workPhone: emp.workPhone ? maskPhone(emp.workPhone) : null,
      workEmail: emp.workEmail,
      bankName: emp.bankName,
      bankBranch: emp.bankBranch,
      bankAccountName: emp.bankAccountName,
      bankProvince: emp.bankProvince,
      bankCity: emp.bankCity,
      bankCardMasked: emp.bankCardNo
        ? maskBankCard(decryptBankCard(emp.bankCardNo))
        : null,
      emergencyContact: emp.emergencyContact,
      emergencyPhone: emp.emergencyPhone ? maskPhone(emp.emergencyPhone) : null,
      emergencyRelation: emp.emergencyRelation,
      attachments: attachments.map((a) => this.toAttachmentVo(a)),
      subordinates: subordinateVos,
    };
  }

  /** 检查用户是否可设为员工 */
  async checkUserAvailable(userId: string): Promise<CheckUserVo> {
    const user = await this.userRepository.findById(userId);
    if (!user || user.enabled !== 'Y') {
      return {
        available: false,
        userId,
        userCode: '',
        name: null,
        mobile: '',
        message: '用户不存在或已禁用',
      };
    }
    const emp =
      await this.employeeRepository.findByUserIdIncludeDeleted(userId);
    if (emp) {
      return {
        available: false,
        userId,
        userCode: user.userCode,
        name: user.name,
        mobile: user.mobile,
        message: '该用户已是员工',
      };
    }
    return {
      available: true,
      userId,
      userCode: user.userCode,
      name: user.name,
      mobile: user.mobile,
      message: '可用',
    };
  }

  // ============================================================
  // 内部工具
  // ============================================================

  /** 生成工号：冲突重试（最多 EMPLOYEE_NO_RETRY 次） */
  private async generateEmployeeNoWithRetry(): Promise<string> {
    for (let i = 0; i < EMPLOYEE_NO_RETRY; i++) {
      const no = await generateEmployeeNo(this.employeeRepository);
      if (!(await this.employeeRepository.existsByEmployeeNo(no))) {
        return no;
      }
    }
    throw new ConflictException('工号生成冲突，请稍后重试');
  }

  /** 上级校验：非自己 + 存在 + 在职 + 无循环 */
  private async validateSupervisor(
    userId: string,
    supervisorId: string,
  ): Promise<void> {
    if (supervisorId === userId) {
      throw new BadRequestException('不能设置自己为上级');
    }
    const sup = await this.employeeRepository.findByUserId(supervisorId);
    if (!sup || sup.status !== EMPLOYEE_STATUS.ACTIVE) {
      throw new NotFoundException('上级不存在或已离职');
    }
    if (await checkCycle(userId, supervisorId, this.employeeRepository)) {
      throw new BadRequestException('不能设置下级为上级（存在循环）');
    }
  }

  /** 批量取 POSITION 快码 label */
  private async buildPositionLabels(
    codes: (string | null)[],
  ): Promise<Map<string, string>> {
    return this.buildQuickCodeLabels('POSITION', codes);
  }

  /** 批量取 POSITION_LEVEL 快码 label */
  private async buildLevelLabels(
    codes: (string | null)[],
  ): Promise<Map<string, string>> {
    return this.buildQuickCodeLabels('POSITION_LEVEL', codes);
  }

  private async buildQuickCodeLabels(
    groupValue: string,
    codes: (string | null)[],
  ): Promise<Map<string, string>> {
    const values = Array.from(new Set(codes.filter((c): c is string => !!c)));
    const map = new Map<string, string>();
    if (values.length === 0) return map;
    const list = await this.quickCodeCacheService.findByGroupValue(groupValue);
    for (const qc of list) {
      if (values.includes(qc.value)) {
        map.set(qc.value, qc.label);
      }
    }
    return map;
  }

  private toVo(e: Employee, positionLabels?: Map<string, string>): EmployeeVo {
    return {
      userId: e.userId,
      employeeNo: e.employeeNo,
      entryDate: e.entryDate,
      status: e.status,
      statusLabel: getStatusLabel(e.status),
      positionCode: e.positionCode,
      positionLabel: positionLabels?.get(e.positionCode ?? '') ?? null,
      user: e.user
        ? {
            id: e.user.id,
            userCode: e.user.userCode,
            name: e.user.name ?? null,
            mobile: e.user.mobile,
            avatar: e.user.avatar ?? null,
          }
        : null,
      architecture: e.architecture
        ? { id: e.architecture.id, name: e.architecture.name }
        : null,
      supervisor: e.supervisor
        ? {
            userId: e.supervisor.userId,
            employeeNo: e.supervisor.employeeNo,
            userCode: e.supervisor.user?.userCode ?? '',
            name: e.supervisor.user?.name ?? null,
          }
        : null,
      gmtCreate: e.gmtCreate,
      gmtModified: e.gmtModified,
    };
  }

  /** 下级列表组装（批量取岗位标签，防 N+1） */
  private async buildSubordinateVos(list: Employee[]): Promise<EmployeeVo[]> {
    const positionLabels = await this.buildPositionLabels(
      list.map((e) => e.positionCode),
    );
    return list.map((e) => this.toVo(e, positionLabels));
  }

  private toAttachmentVo(a: EmployeeAttachment): EmployeeAttachmentVo {
    return {
      id: a.id,
      userId: a.userId,
      category: a.category,
      categoryLabel: a.categoryLabel,
      fileId: a.fileId,
      fileName: a.fileName,
      fileSize: a.fileSize,
      mimeType: a.mimeType,
      description: a.description,
      isRequired: a.isRequired,
      fileUrl: `/api/file/perm-stream/${a.fileId}`,
      gmtCreate: a.gmtCreate,
    };
  }

  /** 当前日期 YYYY-MM-DD */
  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /** 日志 VO（供日志查询） */
  toLogVo(log: {
    id: string;
    userId: string;
    operatorId: string;
    action: string;
    actionLabel: string | null;
    beforeData: object | null;
    afterData: object | null;
    remark: string | null;
    gmtCreate: Date;
  }): EmployeeLogVo {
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
