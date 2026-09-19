import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BillingCategory } from './entities/billing-category.entity';
import {
  CreateBillingCategoryDto,
  QueryBillingCategoryDto,
  UpdateBillingCategoryDto,
} from './billing-category.dto';
import { BillingCategoryRepository } from './billing-category.repository';
import { BILLING_CATEGORY_MAX_DEPTH } from './billing.constants';
import { getTimeInt } from '@app/utils';

/** 分类节点视图对象（tree 端点额外带 children） */
export interface BillingCategoryVo {
  id: string;
  parentId: string | null;
  name: string;
  path: string;
  icon?: string | null;
  sort: number;
  source: 'system' | 'user';
  userId: string | null;
  userName?: string;
  billingCount?: number;
  createTime: number;
  updateTime: number;
  children?: BillingCategoryVo[];
}

/** 树节点内部结构（构建期用） */
interface TreeNode extends BillingCategoryVo {
  children: TreeNode[];
}

@Injectable()
export class BillingCategoryService {
  constructor(private readonly repo: BillingCategoryRepository) {}

  // ============================================================
  // App 端：公共 ∪ 我的
  // ============================================================

  /** 当前用户可见的分类树：系统公共 + 自己私有，扁平转树 */
  async findTreeForUser(userId: string): Promise<BillingCategoryVo[]> {
    this.assertUser(userId);
    const [systemList, userList] = await Promise.all([
      this.repo.findSystemEnabled(),
      this.repo.findUserEnabled(userId),
    ]);
    return this.buildTree([...userList, ...systemList]);
  }

  /** 当前用户可见的扁平列表（不含 children） */
  async findListForUser(userId: string): Promise<BillingCategoryVo[]> {
    this.assertUser(userId);
    const [systemList, userList] = await Promise.all([
      this.repo.findSystemEnabled(),
      this.repo.findUserEnabled(userId),
    ]);
    return [...userList, ...systemList].map((c) => this.toVo(c));
  }

  /**
   * 校验分类对某个用户「可见/可用」：公共分类，或本人的私有分类。
   * 用于创建/修改账单时防止指向别人的私有分类。
   */
  async assertUsable(id: string, userId: string): Promise<BillingCategory> {
    const category = await this.repo.findById(id);
    if (!category || category.enabled !== 'Y') {
      throw new BadRequestException('分类不存在或已被删除');
    }
    if (category.userId !== null && category.userId !== userId) {
      throw new BadRequestException('分类不存在或无权使用');
    }
    return category;
  }

  /** 展开子树：把传入的分类 id 连同其所有后代 id 一起返回（筛父分类含子分类） */
  async expandSubtreeIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const categories = await this.repo.findByIds(ids);
    const result = new Set<string>(ids);
    for (const category of categories) {
      if (!category.path) continue;
      const descendants = await this.repo.findByPathPrefix(category.path);
      for (const child of descendants) result.add(child.id);
    }
    return [...result];
  }

  // ============================================================
  // App 端：用户自己维护私有分类
  // ============================================================

  async createForUser(
    dto: CreateBillingCategoryDto,
    userId: string,
  ): Promise<BillingCategoryVo> {
    this.assertUser(userId);
    return this.create(dto, userId);
  }

  async updateForUser(
    dto: UpdateBillingCategoryDto,
    userId: string,
  ): Promise<BillingCategoryVo> {
    this.assertUser(userId);
    const existing = await this.getOwnedPrivate(dto.id, userId);
    return this.update(existing, dto);
  }

  async removeForUser(id: string, userId: string): Promise<void> {
    this.assertUser(userId);
    const existing = await this.getOwnedPrivate(id, userId);
    await this.remove(existing);
  }

  // ============================================================
  // 后台：可管全部（公共 + 所有用户私有）
  // ============================================================

  /** 后台扁平列表，带 source / userName / billingCount */
  async findAdminList(
    query: QueryBillingCategoryDto,
  ): Promise<BillingCategoryVo[]> {
    const list = await this.repo.findAdminList(query);
    const countMap = await this.repo.countBillsByCategoryIds(
      list.map((c) => c.id),
    );
    return list.map((c) => ({
      ...this.toVo(c),
      userName: this.displayUser(c),
      billingCount: countMap.get(c.id) ?? 0,
    }));
  }

  async createForAdmin(
    dto: CreateBillingCategoryDto,
  ): Promise<BillingCategoryVo> {
    // 后台只建系统公共分类
    return this.create(dto, null);
  }

  async updateForAdmin(
    dto: UpdateBillingCategoryDto,
  ): Promise<BillingCategoryVo> {
    const existing = await this.repo.findById(dto.id);
    if (!existing) {
      throw new NotFoundException(`分类 ${dto.id} 不存在`);
    }
    return this.update(existing, dto);
  }

  async removeForAdmin(id: string): Promise<void> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new NotFoundException(`分类 ${id} 不存在`);
    }
    await this.remove(existing);
  }

  // ============================================================
  // 内部：CRUD 公共实现
  // ============================================================

  /**
   * 创建分类。ownerId 为 null 表示系统公共分类。
   * 唯一性：(ownerId, name)；最多两层。
   */
  private async create(
    dto: CreateBillingCategoryDto,
    ownerId: string | null,
  ): Promise<BillingCategoryVo> {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('分类名称不能为空');
    }

    // 1. 同名预检（DB 唯一键才是真守卫，这里为了给出友好提示）
    const duplicate = await this.repo.findByNameAndOwner(name, ownerId);
    if (duplicate) {
      throw new BadRequestException('已存在同名分类');
    }

    // 2. 父级校验：存在、未删除、层级不超限
    const parent = await this.resolveParent(dto.parentId, ownerId);
    if (parent) {
      const depth = this.depthOf(parent);
      if (depth + 1 > BILLING_CATEGORY_MAX_DEPTH) {
        throw new BadRequestException('最多支持两级分类');
      }
    }

    // 3. 先存一次拿到 id，再用真实 id 拼 path
    const now = getTimeInt();
    const created = await this.repo.save(
      this.repo.create({
        userId: ownerId,
        parentId: parent ? parent.id : null,
        name,
        path: '',
        icon: dto.icon ?? null,
        sort: dto.sort ?? 0,
        enabled: 'Y',
        createTime: now,
        updateTime: now,
      }),
    );
    created.path = parent ? `${parent.path}/${created.id}` : `/${created.id}`;
    const saved = await this.repo.save(created);
    return this.toVo(saved);
  }

  /**
   * 更新分类。不改归属（公共/私有），可改 name / parentId / icon / sort。
   */
  private async update(
    existing: BillingCategory,
    dto: UpdateBillingCategoryDto,
  ): Promise<BillingCategoryVo> {
    const name = dto.name?.trim();
    // 传了 name 就必须是有效值：否则「清空名称保存」会静默保留原名，与 create 的报错行为不一致
    if (dto.name !== undefined && !name) {
      throw new BadRequestException('分类名称不能为空');
    }
    if (name && name !== existing.name) {
      const duplicate = await this.repo.findByNameAndOwner(
        name,
        existing.userId,
      );
      if (duplicate && duplicate.id !== existing.id) {
        throw new BadRequestException('已存在同名分类');
      }
    }

    const parentChanged =
      dto.parentId !== undefined && dto.parentId !== existing.parentId;

    let parent: BillingCategory | null = null;
    if (parentChanged) {
      parent = await this.resolveParent(dto.parentId, existing.userId);
      if (parent) {
        if (parent.id === existing.id) {
          throw new BadRequestException('父分类不能是自己');
        }
        // 不能把父级设成自己的后代，否则树成环
        if (existing.path && parent.path.startsWith(`${existing.path}/`)) {
          throw new BadRequestException('父分类不能是自己的子分类');
        }
        if (this.depthOf(parent) + 1 > BILLING_CATEGORY_MAX_DEPTH) {
          throw new BadRequestException('最多支持两级分类');
        }
      }
    }

    const updated: BillingCategory = {
      ...existing,
      name: name || existing.name,
      icon: dto.icon !== undefined ? dto.icon : existing.icon,
      sort: dto.sort !== undefined ? dto.sort : existing.sort,
      parentId: parentChanged ? (parent ? parent.id : null) : existing.parentId,
      updateTime: getTimeInt(),
    };

    const saved = await this.repo.save(updated);

    // parentId 变了 → 必须重建本节点与所有后代的 path，否则子树查询全失效
    if (parentChanged) {
      await this.rebuildPathAndChildren(saved);
      const refreshed = await this.repo.findById(saved.id);
      return this.toVo(refreshed ?? saved);
    }

    return this.toVo(saved);
  }

  /**
   * 删除分类：有子分类则拒绝；否则一律软删。
   * 软删而非物理删除——历史账单仍要能解析出分类名。
   */
  private async remove(existing: BillingCategory): Promise<void> {
    const childCount = await this.repo.countByPid(existing.id);
    if (childCount > 0) {
      throw new BadRequestException(
        `分类「${existing.name}」下存在子分类，无法删除`,
      );
    }
    await this.repo.update(existing.id, {
      enabled: 'N',
      updateTime: getTimeInt(),
    });
  }

  // ============================================================
  // 内部：工具
  // ============================================================

  private assertUser(userId: string): void {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }
  }

  /** 仅允许操作本人的私有分类（公共分类只能由后台改） */
  private async getOwnedPrivate(
    id: string,
    userId: string,
  ): Promise<BillingCategory> {
    const category = await this.repo.findById(id);
    if (!category || category.enabled !== 'Y') {
      throw new NotFoundException(`分类 ${id} 不存在`);
    }
    if (category.userId === null) {
      throw new ForbiddenException('公共分类不可修改');
    }
    if (category.userId !== userId) {
      throw new ForbiddenException('无权操作他人的分类');
    }
    return category;
  }

  /**
   * 解析父分类。ownerId 为 null（后台建公共分类）时父级也必须是公共分类，
   * 否则会出现「公共分类挂在某个用户私有分类下」这种谁都看不到的孤儿。
   */
  private async resolveParent(
    parentId: string | null | undefined,
    ownerId: string | null,
  ): Promise<BillingCategory | null> {
    if (!parentId) return null;
    const parent = await this.repo.findById(parentId);
    if (!parent || parent.enabled !== 'Y') {
      throw new BadRequestException('父级分类不存在');
    }
    if (ownerId === null) {
      if (parent.userId !== null) {
        throw new BadRequestException('公共分类的父级必须是公共分类');
      }
    } else if (parent.userId !== null && parent.userId !== ownerId) {
      throw new BadRequestException('父级分类不存在');
    }
    return parent;
  }

  /** 由 path 段数推导层级：/a → 1，/a/b → 2 */
  private depthOf(category: BillingCategory): number {
    if (!category.path) return 1;
    return category.path.split('/').filter(Boolean).length;
  }

  /** 重建本节点及所有后代的 path（pid 变更后必须调用，否则子树查询失效） */
  private async rebuildPathAndChildren(
    category: BillingCategory,
  ): Promise<void> {
    let newPath: string;
    if (category.parentId) {
      const parent = await this.repo.findById(category.parentId);
      newPath = parent ? `${parent.path}/${category.id}` : `/${category.id}`;
    } else {
      newPath = `/${category.id}`;
    }

    await this.repo.update(category.id, { path: newPath });

    const children = await this.repo.findByParentId(category.id);
    for (const child of children) {
      child.path = `${newPath}/${child.id}`;
      await this.repo.save(child);
      await this.rebuildPathAndChildren(child);
    }
  }

  /** 扁平列表转树：根 = parentId 为 null，或父级不在集合内（脏数据降级为根） */
  private buildTree(list: BillingCategory[]): BillingCategoryVo[] {
    const map = new Map<string, TreeNode>();
    for (const category of list) {
      map.set(category.id, { ...this.toVo(category), children: [] });
    }

    const roots: TreeNode[] = [];
    for (const node of map.values()) {
      const parent = node.parentId ? map.get(node.parentId) : undefined;
      if (parent) {
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    }

    // 剥掉空 children 数组（前端靠 children 存在与否决定是否展开二级）
    const strip = (nodes: TreeNode[]): BillingCategoryVo[] =>
      nodes.map((node) => {
        const vo: BillingCategoryVo = { ...node };
        if (node.children.length > 0) {
          vo.children = strip(node.children);
        } else {
          delete vo.children;
        }
        return vo;
      });

    return strip(roots);
  }

  /** 展示用的用户标识：姓名 → 昵称 → userCode */
  private displayUser(category: BillingCategory): string | undefined {
    if (category.userId === null) return undefined;
    const user = category.user;
    return user?.name || user?.nickname || category.userId;
  }

  private toVo(category: BillingCategory): BillingCategoryVo {
    return {
      id: category.id,
      parentId: category.parentId,
      name: category.name,
      path: category.path,
      icon: category.icon ?? null,
      sort: category.sort,
      source: category.userId === null ? 'system' : 'user',
      userId: category.userId,
      userName: this.displayUser(category),
      createTime: category.createTime,
      updateTime: category.updateTime,
    };
  }
}
