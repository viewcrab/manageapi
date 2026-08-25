import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, Like, Not } from 'typeorm';
import { Category } from 'src/entities/category.entity';

/**
 * 分类仓储层：封装 Category 实体的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class CategoryRepository {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {}

  /** 全部分类（按 ID 升序） */
  findAll(): Promise<Category[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  findById(id: number): Promise<Category | null> {
    return this.repo.findOneBy({ id });
  }

  findByValue(value: string): Promise<Category | null> {
    return this.repo.findOneBy({ value });
  }

  /** 同 value 且排除指定 ID（更新唯一性校验） */
  findByValueExcluding(
    value: string,
    excludeId: number,
  ): Promise<Category | null> {
    return this.repo.findOne({
      where: { value, id: Not(excludeId) },
    });
  }

  /** path 前缀匹配 */
  findByPathPrefix(path: string): Promise<Category[]> {
    return this.repo.find({ where: { path: Like(`${path}%`) } });
  }

  countByPid(pid: number): Promise<number> {
    return this.repo.count({ where: { pid } });
  }

  /** 指定父节点下的子分类（path 重建递归用） */
  findByPid(pid: number): Promise<Category[]> {
    return this.repo.find({ where: { pid } });
  }

  create(partial: DeepPartial<Category>): Category {
    return this.repo.create(partial);
  }

  save(category: Category): Promise<Category> {
    return this.repo.save(category);
  }

  update(id: number, partial: DeepPartial<Category>): Promise<void> {
    return this.repo.update(id, partial).then(() => undefined);
  }

  delete(id: number): Promise<void> {
    return this.repo.delete(id).then(() => undefined);
  }
}
