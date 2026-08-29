// src/modules/employee/employee-attachment.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { EmployeeAttachment } from './entities/employee-attachment.entity';
import { UploadAttachmentDto } from './employee.dto';
import { EmployeeAttachmentVo } from './vo/employee.vo';
import { EMPLOYEE_ACTION } from './employee.constants';
import { getCategoryLabel, getActionLabel } from './employee.utils';
import { EmployeeAttachmentRepository } from './employee-attachment.repository';
import { EmployeeRepository } from './employee.repository';
import { EmployeeLogRepository } from './employee-log.repository';
import { FileRepository } from '@app/modules/file/file.repository';

/**
 * 员工附件服务：上传 / 删除 / 列表 / 按分类查询。
 */
@Injectable()
export class EmployeeAttachmentService {
  constructor(
    private readonly attachmentRepository: EmployeeAttachmentRepository,
    private readonly employeeRepository: EmployeeRepository,
    private readonly logRepository: EmployeeLogRepository,
    private readonly fileRepository: FileRepository,
  ) {}

  /** 上传附件：校验员工 → 校验文件 → 创建附件 → 记录日志 */
  async upload(
    dto: UploadAttachmentDto,
    operatorId: string,
  ): Promise<EmployeeAttachmentVo> {
    const emp = await this.employeeRepository.findByUserId(dto.userId);
    if (!emp) {
      throw new NotFoundException('员工不存在');
    }

    const file = await this.fileRepository.findRecordById(dto.fileId);
    if (!file) {
      throw new NotFoundException('文件不存在');
    }

    const attachment = this.attachmentRepository.create({
      userId: dto.userId,
      category: dto.category,
      categoryLabel: getCategoryLabel(dto.category),
      fileId: dto.fileId,
      fileName: file.originalName,
      fileSize: file.size,
      mimeType: file.mimeType,
      description: dto.description ?? null,
      isRequired: dto.isRequired ? 1 : 0,
      sortOrder: 0,
      creator: operatorId,
    });
    const saved = await this.attachmentRepository.save(attachment);

    await this.logRepository.save(
      this.logRepository.create({
        userId: dto.userId,
        operatorId,
        action: EMPLOYEE_ACTION.ATTACHMENT_UPLOAD,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.ATTACHMENT_UPLOAD),
        afterData: {
          attachmentId: saved.id,
          category: saved.category,
          fileId: saved.fileId,
        },
      }),
    );

    return this.toVo(saved);
  }

  /** 删除附件：逻辑删除 + 记录日志 */
  async delete(id: string, operatorId: string): Promise<void> {
    const attachment = await this.attachmentRepository.findById(id);
    if (!attachment) {
      throw new NotFoundException('附件不存在');
    }
    await this.attachmentRepository.softDelete(id, operatorId);
    await this.logRepository.save(
      this.logRepository.create({
        userId: attachment.userId,
        operatorId,
        action: EMPLOYEE_ACTION.ATTACHMENT_DELETE,
        actionLabel: getActionLabel(EMPLOYEE_ACTION.ATTACHMENT_DELETE),
        beforeData: {
          attachmentId: attachment.id,
          category: attachment.category,
          fileId: attachment.fileId,
        },
      }),
    );
  }

  /** 附件列表（组装文件访问 URL） */
  async findList(userId: string): Promise<EmployeeAttachmentVo[]> {
    const list = await this.attachmentRepository.findByUserId(userId);
    return list.map((a) => this.toVo(a));
  }

  /** 按分类查询 */
  async findByCategory(
    userId: string,
    category: string,
  ): Promise<EmployeeAttachmentVo[]> {
    const list = await this.attachmentRepository.findByCategory(
      userId,
      category,
    );
    return list.map((a) => this.toVo(a));
  }

  private toVo(a: EmployeeAttachment): EmployeeAttachmentVo {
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
}
