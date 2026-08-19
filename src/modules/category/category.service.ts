import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Not } from 'typeorm';
import { Category } from 'src/entities/category.entity';
import { getTimeInt } from '../../utils/index';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  // 查找所有 按钮id排序
  async findAll(): Promise<Category[]> {
    return this.categoryRepository.find({
      order: { id: 'ASC' }, // 按 ID 排序
    });
  }
  // 查询单个
  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`分类 ID ${id} 不存在`);
    }
    return category;
  }

  async create(dto: Category): Promise<Category> {
    // 1. 检查 value 唯一性
    const exists = await this.categoryRepository.findOneBy({
      value: dto.value,
    });
    if (exists) {
      throw new BadRequestException('分类已存在');
    }

    let parentPath = '';
    if (dto.pid) {
      const parent = await this.categoryRepository.findOneBy({ id: dto.pid });
      if (!parent) {
        throw new BadRequestException('父级分类不存在');
      }
      parentPath = parent.path || `/${parent.id}`;
    }

    // 2. 构建 path：根节点 /1，子节点 /1/3，孙节点 /1/3/7
    const path = dto.pid ? `${parentPath}/${dto.value}` : `${dto.value}`;
    // 注意：此时还不知道新 id，先用占位符

    // 3. 先保存获取 id
    const category = this.categoryRepository.create({
      ...dto,
      pid: dto.pid || null,
      path: '', // 临时空
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    console.log(category);
    const saved = await this.categoryRepository.save(category);

    // 4. 用真实 id 更新 path
    const finalPath = path.replace(/\$\{id\}/g, saved.id.toString());
    saved.path = finalPath;

    return this.categoryRepository.save(saved); // 再次保存 path
  }

  async findTree(): Promise<CategoryTreeItem[]> {
    const allCategories = await this.categoryRepository.find({
      order: { id: 'ASC' },
    });

    // 转为 Map 提升查找效率
    const categoryMap = new Map<number, CategoryTreeItem>();
    allCategories.forEach((cat: CategoryItem) => {
      categoryMap.set(cat.id, {
        id: cat.id,
        pid: cat.pid,
        label: cat.label,
        value: cat.value,
        path: cat.path,
        icon: cat.icon,
        desc: cat.desc,
        children: [],
      });
    });

    const root: CategoryTreeItem[] = [];

    categoryMap.forEach((item: CategoryTreeItem) => {
      if (item.pid === null || item.pid === undefined) {
        root.push(item);
      } else {
        const parent = categoryMap.get(item.pid);
        if (parent && parent.children) {
          parent.children.push(item);
        }
        // 如果父级不存在（脏数据），可选择忽略或报错
      }
    });

    // 递归移除空 children 数组（可选）
    const removeEmptyChildren = (items: CategoryTreeItem[]) => {
      items.forEach((item: CategoryTreeItem) => {
        if (item.children && item.children.length === 0) {
          item.children = undefined;
        } else if (item.children) {
          removeEmptyChildren(item.children);
        }
      });
    };

    removeEmptyChildren(root);
    return root;
  }

  // 搜索路径开头的数据
  async findPathCategories(path: string) {
    return this.categoryRepository.find({
      where: {
        path: Like(`${path}%`), // ✅ 匹配以 "company" 开头的 path
      },
    });
  }
  /**
   * 更新分类（支持修改 value、pid、label 等）
   */
  async update(id: number, updateDto: Partial<Category>): Promise<Category> {
    // 1. 获取原分类
    const existing = await this.categoryRepository.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException(`分类 ID ${id} 不存在`);
    }

    // 2. 如果 value 被修改，检查唯一性（排除自己）
    if (updateDto.value !== undefined && updateDto.value !== existing.value) {
      const duplicate = await this.categoryRepository.findOne({
        where: {
          value: updateDto.value,
          id: Not(id),
        },
      });
      if (duplicate) {
        throw new BadRequestException(`分类值 "${updateDto.value}" 已存在`);
      }
    }

    // 3. 如果 pid 被修改，校验新父级是否存在
    let newPid = existing.pid;
    if (updateDto.pid !== undefined && updateDto.pid !== existing.pid) {
      if (updateDto.pid === null || updateDto.pid === 0) {
        newPid = null;
      } else {
        const parent = await this.categoryRepository.findOneBy({
          id: updateDto.pid,
        });
        if (!parent) {
          throw new BadRequestException('指定的父级分类不存在');
        }
        newPid = parent.id;
      }
    }

    // 4. 合并更新数据（保留未传字段）
    const updatedData = {
      ...existing,
      ...updateDto,
      pid: newPid, // 使用校验后的 pid
      value: existing?.value, // value不能修改
    };

    // 5. 先保存基础信息（获取最新状态）
    const saved = await this.categoryRepository.save(updatedData);

    // 6. 【关键】如果 value 或 pid 改变，必须重建当前节点及所有子节点的 path
    if (updateDto.pid !== undefined && updateDto.pid !== existing.pid) {
      await this.rebuildPathAndChildren(saved);
    }

    return saved;
  }

  private async rebuildPathAndChildren(category: Category): Promise<void> {
    // Step 1: 重新计算当前节点的 path
    let newPath = '';
    if (category.pid) {
      const parent = await this.categoryRepository.findOneBy({
        id: category.pid,
      });
      if (parent) {
        newPath = `${parent.path}/${category.value}`;
      } else {
        newPath = `/${category.value}`; // 父级被删？降级为根
      }
    } else {
      newPath = `/${category.value}`;
    }

    // Step 2: 更新当前节点 path
    await this.categoryRepository.update(category.id, { path: newPath });

    // Step 3: 递归更新所有子节点
    const children = await this.categoryRepository.find({
      where: { pid: category.id },
    });

    for (const child of children) {
      // 临时更新 child 的 path（基于新父 path）
      child.path = `${newPath}/${child.value}`;
      await this.categoryRepository.save(child);
      // 递归处理孙子
      await this.rebuildPathAndChildren(child);
    }
  }

  /**
   * 删除分类（检查是否有子分类）
   */
  async remove(id: number): Promise<void> {
    // 1. 检查分类是否存在
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`分类 ID ${id} 不存在`);
    }

    // 2. 检查是否有子分类
    const hasChildren = await this.categoryRepository.count({
      where: { pid: id },
    });

    if (hasChildren > 0) {
      throw new BadRequestException(`分类 "${category.label}" 下存在子分类，无法删除`);
    }

    // 3. 执行删除
    await this.categoryRepository.delete(id);
  }

  // 或者使用软删除（推荐）
  async softRemove(id: number): Promise<void> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`分类 ID ${id} 不存在`);
    }

    // 检查是否有子分类
    const hasChildren = await this.categoryRepository.count({
      where: { pid: id },
    });

    if (hasChildren > 0) {
      throw new BadRequestException(`分类 "${category.label}" 下存在子分类，无法删除`);
    }

    // 软删除：可以添加一个 deleted_at 字段，或直接物理删除
    await this.categoryRepository.delete(id);
  }
}
