import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, TreeRepository } from 'typeorm';
import { QuestionCategory } from './question-category.entity';
import { getTimeInt } from '@app/utils';

@Injectable()
export class QuestionCategoryService {
  constructor(
    @InjectRepository(QuestionCategory)
    private categoryRepository: TreeRepository<QuestionCategory>,
  ) {}

  /**
   * 创建分类
   */
  async create(
    data: {
      name: string;
      description?: string;
      parentId?: string;
      sort?: number;
    },
    userId: string,
  ): Promise<QuestionCategory> {
    const category = new QuestionCategory();
    category.name = data.name;
    category.description = data.description;
    category.sort = data.sort || 0;
    category.createUserCode = userId;
    category.createTime = getTimeInt();
    category.updateTime = getTimeInt();

    if (data.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: data.parentId },
      });
      if (!parent) {
        throw new NotFoundException('父分类不存在');
      }
      category.parent = parent;
    }

    return this.categoryRepository.save(category);
  }

  /**
   * 更新分类
   */
  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      sort?: number;
      parentId?: string;
    },
  ): Promise<QuestionCategory> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['parent'],
    });

    if (!category) {
      throw new NotFoundException('分类不存在');
    }

    if (data.name !== undefined) category.name = data.name;
    if (data.description !== undefined) category.description = data.description;
    if (data.sort !== undefined) category.sort = data.sort;

    if (data.parentId !== undefined) {
      if (data.parentId === null) {
        category.parent = undefined;
      } else {
        const parent = await this.categoryRepository.findOne({
          where: { id: data.parentId },
        });
        if (!parent) {
          throw new NotFoundException('父分类不存在');
        }
        // 检查是否将自己设为父分类
        if (parent.id === id) {
          throw new Error('不能将自己设为父分类');
        }
        category.parent = parent;
      }
    }

    category.updateTime = getTimeInt();
    return this.categoryRepository.save(category);
  }

  /**
   * 删除分类
   */
  async delete(id: string): Promise<void> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['children'],
    });

    if (!category) {
      throw new NotFoundException('分类不存在');
    }

    if (category.children && category.children.length > 0) {
      throw new Error('该分类下有子分类，不能删除');
    }

    await this.categoryRepository.remove(category);
  }

  /**
   * 获取分类树
   */
  async getTree(): Promise<QuestionCategory[]> {
    const trees = await this.categoryRepository.findTrees();
    return this.sortTree(trees);
  }

  /**
   * 获取分类列表（扁平化）
   */
  async getList(): Promise<QuestionCategory[]> {
    return this.categoryRepository.find({
      where: { enabled: 'Y' },
      order: { sort: 'ASC', createTime: 'DESC' },
    });
  }

  /**
   * 获取分类详情
   */
  async getById(id: string): Promise<QuestionCategory> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });

    if (!category) {
      throw new NotFoundException('分类不存在');
    }

    return category;
  }

  /**
   * 递归排序树
   */
  private sortTree(categories: QuestionCategory[]): QuestionCategory[] {
    return categories
      .sort((a, b) => a.sort - b.sort)
      .map((cat) => {
        if (cat.children && cat.children.length > 0) {
          cat.children = this.sortTree(cat.children);
        }
        return cat;
      });
  }
}
