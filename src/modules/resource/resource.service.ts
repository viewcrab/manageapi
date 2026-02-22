// resource.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resource } from './entities/resource.entity';
import {
  CreateResourceDto,
  UpdateResourceDto,
  ResourceTreeQueryDto,
  ResourceElemntQueryDto,
} from './dto/resource.dto';
import { ResourceTreeVo } from './vo/resource.vo';
import { plainToInstance } from 'class-transformer';
@Injectable()
export class ResourceService {
  constructor(
    @InjectRepository(Resource)
    private resourceRepository: Repository<Resource>,
  ) { }

  async create(dto: CreateResourceDto): Promise<Resource> {
    const { pid, system, resourceName, type } = dto;

    // 🔒 可选：校验父资源是否存在（非根节点）
    if (pid) {
      const parent = await this.resourceRepository.findOneBy({ id: pid });
      if (!parent) {
        throw new NotFoundException(`父资源 ID ${pid} 不存在`);
      }
      // 可选：校验父子 system 是否一致
      if (parent.system !== system) {
        throw new BadRequestException('子资源必须与父资源属于同一系统');
      }
    }

    // 🔒 校验唯一性：同一系统内 resourceName 唯一
    const exists = await this.resourceRepository.existsBy({
      system,
      resourceName,
      type,
    });
    if (exists) {
      throw new BadRequestException(
        `系统 "${system}" 中已存在相同的"${resourceName}"的资源`,
      );
    }

    // 创建实体
    const resource = this.resourceRepository.create({
      ...dto, // 如果没传 id，自动生成 UUID
      pid: dto.pid || null, // 确保空值转为 null
    });

    return this.resourceRepository.save(resource);
  }

  async update(dto: UpdateResourceDto): Promise<Resource> {
    const resource = await this.resourceRepository.findOneBy({ id: dto.id });
    if (!resource) throw new NotFoundException(`资源 ${dto.id} 不存在`);

    // 如果更新了 pid，校验新父节点
    if (dto.pid !== undefined) {
      if (dto.pid) {
        const parent = await this.resourceRepository.findOneBy({ id: dto.pid });
        if (!parent) throw new NotFoundException(`父资源 ${dto.pid} 不存在`);
        if (parent.system !== resource.system) {
          throw new BadRequestException('子资源必须与父资源属于同一系统');
        }
      }
      resource.pid = dto.pid || null;
    }

    // 更新其他字段
    Object.assign(resource, {
      ...dto,
      pid: undefined, // 已处理
    });

    return this.resourceRepository.save(resource);
  }

  async move(id: string, targetPid: string | null): Promise<Resource> {
    const resource = await this.resourceRepository.findOneBy({ id });
    if (!resource) throw new NotFoundException(`资源 ${id} 不存在`);

    // 防止移动到自己或自己的子节点（循环）
    if (targetPid) {
      if (targetPid === id) {
        throw new BadRequestException('不能将资源移动到自身');
      }
      // 检查 targetPid 是否是 resource 的子节点
      const ancestors = await this.getAncestors(targetPid);
      if (ancestors.some((a) => a.id === id)) {
        throw new BadRequestException('目标父节点不能是当前节点的子节点');
      }
    }

    // 校验目标父节点系统一致性
    if (targetPid) {
      const targetParent = await this.resourceRepository.findOneBy({
        id: targetPid,
      });
      if (!targetParent)
        throw new NotFoundException(`目标父节点 ${targetPid} 不存在`);
      if (targetParent.system !== resource.system) {
        throw new BadRequestException('只能在同一系统内移动');
      }
    }

    resource.pid = targetPid;
    return this.resourceRepository.save(resource);
  }

  // 辅助方法：获取某节点的所有祖先
  private async getAncestors(id: string): Promise<Resource[]> {
    const ancestors: Resource[] = [];
    let currentId = id;
    while (currentId) {
      const node = await this.resourceRepository.findOneBy({ id: currentId });
      if (!node || !node.pid) break;
      ancestors.push(node);
      currentId = node.pid;
    }
    return ancestors;
  }
  async remove(id: string): Promise<void> {
    // 1. 检查资源是否存在
    const resource = await this.resourceRepository.findOneBy({ id });
    if (!resource) {
      throw new NotFoundException(`资源 ${id} 不存在`);
    }

    // 2. 检查是否有子资源（即是否有其他资源的 pid = 当前 id）
    const hasChildren = await this.resourceRepository.existsBy({ pid: id });
    if (hasChildren) {
      throw new BadRequestException(
        `资源 "${resource.resourceName}" 下存在子资源，无法删除`,
      );
    }
    // 3. 执行删除
    await this.resourceRepository.delete(id);
  }

  async getTree(query: ResourceTreeQueryDto): Promise<ResourceTreeVo[]> {
    const { system, terminal } = query;
    if (!system) {
      throw new NotFoundException(`资源 不存在`);
    }
    // 1. 查询所有符合条件的资源（未删除）
    const qb = this.resourceRepository
      .createQueryBuilder('r')
      .where('r.system = :system', { system })
      .orderBy('r.sort', 'ASC');

    // 如果启用了软删除，自动排除 deletedAt 不为 null 的记录（TypeORM 默认行为）
    // 若手动控制，可加：.andWhere('r.deletedAt IS NULL')

    if (terminal) {
      // 注意：resourceType 是 simple-array，存储为 "WEB,APP"
      // 使用 PostgreSQL 可用 &&，MySQL 需用 FIND_IN_SET 或 JSON
      // 这里用通用方式：加载后内存过滤（数据量不大时安全）
      // 或改用 raw query（见下方优化建议）
    }

    const resources = await qb.getMany();

    // 2. 如果有 terminal 过滤，在内存中过滤（避免数据库兼容问题）
    const filtered = terminal
      ? resources.filter((r) => (r.resourceType as string[]).includes(terminal))
      : resources;

    // 3. 构建树
    return this.buildTree(filtered);
  }

  async getTreeMenu(query: ResourceTreeQueryDto): Promise<ResourceTreeVo[]> {
    const { system, terminal } = query;
    if (!system) {
      throw new NotFoundException(`资源 不存在`);
    }
    // 1. 查询所有符合条件的资源（未删除）
    const qb = this.resourceRepository
      .createQueryBuilder('r')
      .where('r.system = :system', { system })
      .andWhere('r.type IN (:...types)', { types: ['MENU', 'PAGE'] }) // 关键修改点
      .orderBy('r.sort', 'ASC');

    // 如果启用了软删除，自动排除 deletedAt 不为 null 的记录（TypeORM 默认行为）
    // 若手动控制，可加：.andWhere('r.deletedAt IS NULL')

    if (terminal) {
      // 注意：resourceType 是 simple-array，存储为 "WEB,APP"
      // 使用 PostgreSQL 可用 &&，MySQL 需用 FIND_IN_SET 或 JSON
      // 这里用通用方式：加载后内存过滤（数据量不大时安全）
      // 或改用 raw query（见下方优化建议）
    }

    const resources = await qb.getMany();

    // 2. 如果有 terminal 过滤，在内存中过滤（避免数据库兼容问题）
    const filtered = terminal
      ? resources.filter((r) => (r.resourceType as string[]).includes(terminal))
      : resources;

    // 3. 构建树
    return this.buildTree(filtered);
  }

  async getResoureChildren(query: ResourceElemntQueryDto): Promise<Resource[]> {
    const { system, pid } = query;
    if (!system) {
      throw new NotFoundException(`资源 不存在`);
    }
    // 1. 查询所有符合条件的资源（未删除）
    const qb = this.resourceRepository
      .createQueryBuilder('r')
      .where('r.system = :system', { system })
      .andWhere('r.pid = :pid', { pid })
      .orderBy('r.sort', 'ASC');
    const resources = await qb.getMany();
    return resources;
  }

  private buildTree(resources: Resource[]): ResourceTreeVo[] {
    const map = new Map<string, ResourceTreeVo>();
    const roots: ResourceTreeVo[] = [];

    // 转 VO 并建立 ID 索引
    for (const res of resources) {
      const vo = plainToInstance(ResourceTreeVo, res);
      vo.children = [];
      map.set(res.id, vo);
    }

    // 建立父子关系
    for (const res of resources) {
      const vo = map.get(res.id)!;
      if (res.pid && map.has(res.pid)) {
        // 有父节点且父节点在当前结果集中
        map.get(res.pid)!.children.push(vo);
      } else {
        // 根节点（pid 为 null 或父不在当前筛选结果中）
        roots.push(vo);
      }
    }

    return roots;
  }
}
