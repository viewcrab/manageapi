// resource.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, IsNull } from 'typeorm';
import { Resource, ResourceType } from './entities/resource.entity';

/**
 * 资源仓储层：封装 Resource 实体的数据访问。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class ResourceRepository {
  constructor(
    @InjectRepository(Resource)
    private readonly repo: Repository<Resource>,
  ) {}

  /** 按 ID 查询资源 */
  findById(id: string): Promise<Resource | null> {
    return this.repo.findOneBy({ id });
  }

  /** 同一系统内同 name+type 的资源是否已存在 */
  existsBySystemAndName(
    system: string,
    resourceName: string,
    type?: ResourceType,
  ): Promise<boolean> {
    return this.repo.existsBy({ system, resourceName, type });
  }

  /** 是否存在以 pid 为父的子资源 */
  existsByPid(pid: string): Promise<boolean> {
    return this.repo.existsBy({ pid });
  }

  /** 构造未持久化的 Resource 实例 */
  create(partial: DeepPartial<Resource>): Resource {
    return this.repo.create(partial);
  }

  /** 保存资源 */
  save(resource: Resource): Promise<Resource> {
    return this.repo.save(resource);
  }

  /** 批量保存（同级重排序时一次落库，避免 N 次 UPDATE） */
  saveMany(resources: Resource[]): Promise<Resource[]> {
    return this.repo.save(resources);
  }

  /** 物理删除资源 */
  delete(id: string) {
    return this.repo.delete(id);
  }

  /**
   * 查询某系统下的资源（按 sort 升序）。
   * @param types 可选：仅查指定 type 集合（如菜单树只查 MENU/PAGE）
   */
  async findBySystem(system: string, types?: string[]): Promise<Resource[]> {
    const qb = this.repo
      .createQueryBuilder('r')
      .where('r.system = :system', { system })
      .orderBy('r.sort', 'ASC');
    if (types?.length) {
      qb.andWhere('r.type IN (:...types)', { types });
    }
    return qb.getMany();
  }

  /**
   * 查询某父节点下的直接子资源（按 sort 升序），支持 pid=null（根节点）—— 拖拽移动后重排序用。
   * **传 system**：根节点（pid=null）是所有系统共用的边界，不按系统过滤会把别的系统的
   * 根资源也一起重编号。
   */
  findByPid(pid: string | null, system?: string): Promise<Resource[]> {
    return this.repo.find({
      where: {
        pid: pid === null ? IsNull() : pid,
        ...(system ? { system } : {}),
      },
      order: { sort: 'ASC' },
    });
  }

  /** 查询某系统下指定父节点的直接子资源 */
  async findChildrenBySystem(system: string, pid: string): Promise<Resource[]> {
    return this.repo
      .createQueryBuilder('r')
      .where('r.system = :system', { system })
      .andWhere('r.pid = :pid', { pid })
      .orderBy('r.sort', 'ASC')
      .getMany();
  }

  /** 沿 pid 链向上收集某节点的全部祖先（用于防环校验） */
  async findAncestors(id: string): Promise<Resource[]> {
    const ancestors: Resource[] = [];
    let currentId = id;
    while (currentId) {
      const node = await this.repo.findOneBy({ id: currentId });
      if (!node || !node.pid) break;
      ancestors.push(node);
      currentId = node.pid;
    }
    return ancestors;
  }
}
