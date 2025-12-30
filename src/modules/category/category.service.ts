import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from 'src/entities/category.entity';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) { }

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
    });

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
}
