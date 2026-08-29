// src/modules/employee/employee-attachment.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { EmployeeAttachment } from './entities/employee-attachment.entity';

/**
 * 员工附件仓储层：封装 EmployeeAttachment 的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class EmployeeAttachmentRepository {
  constructor(
    @InjectRepository(EmployeeAttachment)
    private readonly repo: Repository<EmployeeAttachment>,
  ) {}

  /** 主键查询（排除已删除） */
  findById(id: string): Promise<EmployeeAttachment | null> {
    return this.repo.findOne({ where: { id, isDeleted: 0 } });
  }

  /** 查询员工所有附件 */
  findByUserId(userId: string): Promise<EmployeeAttachment[]> {
    return this.repo.find({
      where: { userId, isDeleted: 0 },
      order: { sortOrder: 'ASC', gmtCreate: 'ASC' },
    });
  }

  /** 按分类查询 */
  findByCategory(
    userId: string,
    category: string,
  ): Promise<EmployeeAttachment[]> {
    return this.repo.find({
      where: { userId, category, isDeleted: 0 },
      order: { sortOrder: 'ASC', gmtCreate: 'ASC' },
    });
  }

  create(partial: DeepPartial<EmployeeAttachment>): EmployeeAttachment {
    return this.repo.create(partial);
  }

  save(attachment: EmployeeAttachment): Promise<EmployeeAttachment> {
    return this.repo.save(attachment);
  }

  /** 逻辑删除单条附件 */
  async softDelete(id: string, modifier?: string): Promise<void> {
    await this.repo.update(
      { id, isDeleted: 0 },
      { isDeleted: 1, modifier: modifier ?? null },
    );
  }

  /** 批量逻辑删除员工所有附件 */
  async batchSoftDelete(userId: string, modifier?: string): Promise<void> {
    await this.repo.update(
      { userId, isDeleted: 0 },
      { isDeleted: 1, modifier: modifier ?? null },
    );
  }
}
