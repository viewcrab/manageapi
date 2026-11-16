// resource.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Resource } from './entities/resource.entity';
import {
  CreateResourceDto,
  UpdateResourceDto,
  ResourceTreeQueryDto,
  ResourceElemntQueryDto,
} from './dto/resource.dto';
import { ResourceTreeVo } from './vo/resource.vo';
import { plainToInstance } from 'class-transformer';
import { ResourceRepository } from './resource.repository';

@Injectable()
export class ResourceService {
  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 ResourceRepository
    private readonly resourceRepository: ResourceRepository,
  ) {}

  async create(dto: CreateResourceDto): Promise<Resource> {
    const { pid, system, resourceName, type } = dto;

    // 🔒 可选：校验父资源是否存在（非根节点）
    if (pid) {
      const parent = await this.resourceRepository.findById(pid);
      if (!parent) {
        throw new NotFoundException(`父资源 ID ${pid} 不存在`);
      }
      // 可选：校验父子 system 是否一致
      if (parent.system !== system) {
        throw new BadRequestException('子资源必须与父资源属于同一系统');
      }
    }

    // 🔒 校验唯一性：同一系统内 resourceName 唯一
    const exists = await this.resourceRepository.existsBySystemAndName(
      system,
      resourceName,
      type,
    );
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
    const resource = await this.resourceRepository.findById(dto.id);
    if (!resource) throw new NotFoundException(`资源 ${dto.id} 不存在`);

    // 如果更新了 pid，校验新父节点
    if (dto.pid !== undefined) {
      if (dto.pid) {
        const parent = await this.resourceRepository.findById(dto.pid);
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

  /**
   * 移动资源节点（拖拽排序）。
   *
   * @param targetPid   目标父节点；null = 移到根节点
   * @param targetIndex 在新父节点下的位置（0 起，**不含被移动节点自身**）；不传 = 追加到末尾
   *
   * 树的兄弟顺序只由 `sort` 决定（`findBySystem` 按 sort 升序），所以移动后必须
   * 把目标父节点下的子资源按新顺序重新编号 1..n —— 否则「拖到 B 和 C 中间」只会变成
   * 「挂到 A 下面」而位置随机。只写真正变了的行，一次 save 落库。
   */
  async move(
    id: string,
    targetPid: string | null,
    targetIndex?: number,
  ): Promise<Resource> {
    const resource = await this.resourceRepository.findById(id);
    if (!resource) throw new NotFoundException(`资源 ${id} 不存在`);

    // 防止移动到自己或自己的子节点（循环）
    if (targetPid) {
      if (targetPid === id) {
        throw new BadRequestException('不能将资源移动到自身');
      }
      // 检查 targetPid 是否是 resource 的子节点
      const ancestors = await this.resourceRepository.findAncestors(targetPid);
      if (ancestors.some((a) => a.id === id)) {
        throw new BadRequestException('目标父节点不能是当前节点的子节点');
      }
    }

    // 校验目标父节点系统一致性
    if (targetPid) {
      const targetParent = await this.resourceRepository.findById(targetPid);
      if (!targetParent)
        throw new NotFoundException(`目标父节点 ${targetPid} 不存在`);
      if (targetParent.system !== resource.system) {
        throw new BadRequestException('只能在同一系统内移动');
      }
    }

    // 1. 取目标父节点现有的子节点（排序前的快照，用来判断哪些 sort 真的变了）
    //    带上 system：pid=null 的「根节点」是各系统共用的边界，不能跨系统重编号
    const siblings = (
      await this.resourceRepository.findByPid(targetPid, resource.system)
    ).filter((r) => r.id !== id);
    const sortBefore = new Map(siblings.map((r) => [r.id, r.sort]));

    // 2. 插到目标位置并整体重新编号
    const index =
      targetIndex === undefined || targetIndex === null
        ? siblings.length
        : Math.max(0, Math.min(targetIndex, siblings.length));
    siblings.splice(index, 0, resource);
    siblings.forEach((r, i) => {
      r.sort = i + 1;
    });

    resource.pid = targetPid;

    // 3. 被移动节点必须落库（pid/sort 都可能变），其余只在 sort 变化时写
    const changed = siblings.filter(
      (r) => r.id === id || sortBefore.get(r.id) !== r.sort,
    );
    if (changed.length > 0) {
      await this.resourceRepository.saveMany(changed);
    }
    return resource;
  }

  async remove(id: string): Promise<void> {
    // 1. 检查资源是否存在
    const resource = await this.resourceRepository.findById(id);
    if (!resource) {
      throw new NotFoundException(`资源 ${id} 不存在`);
    }

    // 2. 检查是否有子资源（即是否有其他资源的 pid = 当前 id）
    const hasChildren = await this.resourceRepository.existsByPid(id);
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
    const resources = await this.resourceRepository.findBySystem(system);

    // 如果有 terminal 过滤，在内存中过滤（resourceType 为 simple-array，避免数据库兼容问题）
    const filtered = terminal
      ? resources.filter((r) => (r.resourceType as string[]).includes(terminal))
      : resources;

    // 构建树
    return this.buildTree(filtered);
  }

  async getTreeMenu(query: ResourceTreeQueryDto): Promise<ResourceTreeVo[]> {
    const { system, terminal } = query;
    if (!system) {
      throw new NotFoundException(`资源 不存在`);
    }
    // 菜单树只查 MENU / PAGE 类型
    const resources = await this.resourceRepository.findBySystem(system, [
      'MENU',
      'PAGE',
    ]);

    // 如果有 terminal 过滤，在内存中过滤
    const filtered = terminal
      ? resources.filter((r) => (r.resourceType as string[]).includes(terminal))
      : resources;

    // 构建树
    return this.buildTree(filtered);
  }

  async getResoureChildren(query: ResourceElemntQueryDto): Promise<Resource[]> {
    const { system, pid } = query;
    if (!system) {
      throw new NotFoundException(`资源 不存在`);
    }
    return this.resourceRepository.findChildrenBySystem(system, pid);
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
