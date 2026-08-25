// quickCode.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, Like } from 'typeorm';
import { QuickCodeGroup, QuickCode } from './quickCode.entity';
import { QueryQuickCodeGroupDto } from './quickCode.dto';

/**
 * 快码仓储层：封装 QuickCodeGroup / QuickCode 的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class QuickCodeRepository {
  constructor(
    @InjectRepository(QuickCodeGroup)
    private readonly groupRepo: Repository<QuickCodeGroup>,
    @InjectRepository(QuickCode)
    private readonly codeRepo: Repository<QuickCode>,
  ) {}

  // ============================================================
  // 快码组
  // ============================================================

  findGroupByValue(groupValue: string): Promise<QuickCodeGroup | null> {
    return this.groupRepo.findOneBy({ groupValue });
  }

  findGroupById(id: number): Promise<QuickCodeGroup | null> {
    return this.groupRepo.findOneBy({ id });
  }

  createGroup(partial: DeepPartial<QuickCodeGroup>): QuickCodeGroup {
    return this.groupRepo.create(partial);
  }

  saveGroup(group: QuickCodeGroup): Promise<QuickCodeGroup> {
    return this.groupRepo.save(group);
  }

  deleteGroup(id: number): Promise<void> {
    return this.groupRepo.delete(id).then(() => undefined);
  }

  /** 分页查询快码组 */
  async findGroupList(
    query: QueryQuickCodeGroupDto,
  ): Promise<{ list: QuickCodeGroup[]; total: number }> {
    const { groupLabel, groupValue, page = 1, pageSize = 10 } = query;

    const qb = this.groupRepo
      .createQueryBuilder('group')
      .orderBy('group.createTime', 'DESC');

    if (groupLabel) {
      qb.andWhere('group.groupLabel LIKE :groupLabel', {
        groupLabel: `%${groupLabel}%`,
      });
    }
    if (groupValue) {
      qb.andWhere('group.groupValue LIKE :groupValue', {
        groupValue: `%${groupValue}%`,
      });
    }

    const [list, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { list, total };
  }

  // ============================================================
  // 快码
  // ============================================================

  findAll(): Promise<QuickCode[]> {
    return this.codeRepo.find({ order: { id: 'ASC' } });
  }

  findById(id?: number): Promise<QuickCode | null> {
    return this.codeRepo.findOneBy({ id });
  }

  findByValue(value: string): Promise<QuickCode | null> {
    return this.codeRepo.findOneBy({ value });
  }

  findByGroupValue(groupValue: string): Promise<QuickCode[]> {
    return this.codeRepo.find({
      where: { groupCode: groupValue },
      order: { id: 'ASC' },
    });
  }

  countByGroupCode(groupCode: string): Promise<number> {
    return this.codeRepo.count({ where: { groupCode } });
  }

  /** 指定父节点下的快码（path 重建递归用） */
  findByPid(pid: number): Promise<QuickCode[]> {
    return this.codeRepo.find({ where: { pid } });
  }

  findByPathPrefix(path: string): Promise<QuickCode[]> {
    return this.codeRepo.find({ where: { path: Like(`${path}%`) } });
  }

  create(partial: DeepPartial<QuickCode>): QuickCode {
    return this.codeRepo.create(partial);
  }

  save(code: QuickCode): Promise<QuickCode> {
    return this.codeRepo.save(code);
  }

  update(id: number, partial: DeepPartial<QuickCode>): Promise<void> {
    return this.codeRepo.update(id, partial).then(() => undefined);
  }

  delete(id: number): Promise<void> {
    return this.codeRepo.delete(id).then(() => undefined);
  }
}
