// resource-module.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { ResourceModule } from './entities/resource-module.entity';
import { QueryResourceModuleDto } from './dto/resource-module.dto';

/**
 * 资源模块仓储层：封装 ResourceModule 实体的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class ResourceModuleRepository {
  constructor(
    @InjectRepository(ResourceModule)
    private readonly repo: Repository<ResourceModule>,
  ) {}

  /** 按 ID 查询模块 */
  findById(id: string): Promise<ResourceModule | null> {
    return this.repo.findOneBy({ id });
  }

  /** 按系统标识查询模块 */
  findBySystem(system: string): Promise<ResourceModule | null> {
    return this.repo.findOneBy({ system });
  }

  /** 构造未持久化的 ResourceModule 实例 */
  create(partial: DeepPartial<ResourceModule>): ResourceModule {
    return this.repo.create(partial);
  }

  /** 保存模块 */
  save(module: ResourceModule): Promise<ResourceModule> {
    return this.repo.save(module);
  }

  /** 物理删除模块 */
  delete(id: string) {
    return this.repo.delete(id);
  }

  /** 分页查询模块（name/system 过滤） */
  async findList(
    query: QueryResourceModuleDto,
  ): Promise<{ list: ResourceModule[]; total: number }> {
    const { name, system, page = 1, pageSize = 10 } = query;

    const qb = this.repo.createQueryBuilder('m');

    if (name) {
      qb.andWhere('m.name LIKE :name', { name: `%${name}%` });
    }
    if (system) {
      qb.andWhere('m.system = :system', { system });
    }

    const [list, total] = await qb
      .orderBy('m.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { list, total };
  }

  /** system 是否已被占用（可选排除指定 ID，用于编辑校验） */
  async isSystemTaken(system: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('m')
      .where('m.system = :system', { system });
    if (excludeId) {
      qb.andWhere('m.id != :excludeId', { excludeId });
    }
    const result = await qb.getOne();
    return !!result;
  }
}
