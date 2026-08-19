import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Not } from 'typeorm';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
import { getTimeInt } from '../../utils/index';
import { QueryQuickCodeGroupDto } from './quickCode.dto';

@Injectable()
export class QuickCodeService {
  constructor(
    @InjectRepository(QuickCodeGroup)
    private quickCodeGroupRepository: Repository<QuickCodeGroup>,
    @InjectRepository(QuickCode)
    private quickCodeRepository: Repository<QuickCode>,
  ) { }

  async createGroup(dto: QuickCodeGroup) {
    const exists = await this.quickCodeGroupRepository.findOneBy({
      groupValue: dto.groupValue,
    });
    if (exists) {
      throw new BadRequestException('快码组已经存在');
    }

    const QuickCode = this.quickCodeGroupRepository.create({
      ...dto,
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });
    return await this.quickCodeGroupRepository.save(QuickCode);
  }

  // 分页查询快码组列表
  async findGroupList(query: QueryQuickCodeGroupDto) {
    const { groupLabel, groupValue, page = 1, pageSize = 10 } = query;

    const qb = this.quickCodeGroupRepository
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

    const [items, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      list: items,
      total,
      page,
      pageSize,
    };
  }

  // 更新快码组
  async updateGroup(id: number, dto: Partial<QuickCodeGroup>) {
    const group = await this.quickCodeGroupRepository.findOneBy({ id });
    if (!group) {
      throw new NotFoundException('快码组不存在');
    }

    Object.assign(group, {
      ...dto,
      updateTime: getTimeInt(),
    });

    return await this.quickCodeGroupRepository.save(group);
  }

  // 删除快码组
  async deleteGroup(id: number) {
    const group = await this.quickCodeGroupRepository.findOneBy({ id });
    if (!group) {
      throw new NotFoundException('快码组不存在');
    }

    // 检查快码组下是否有快码
    const quickCodeCount = await this.quickCodeRepository.count({
      where: { groupCode: group.groupValue },
    });

    if (quickCodeCount > 0) {
      throw new BadRequestException(
        `该快码组下存在 ${quickCodeCount} 个快码，请先删除快码后再删除快码组`,
      );
    }

    await this.quickCodeGroupRepository.delete(id);
  }

  // 根据 groupValue 查询快码列表
  async findByGroupValue(groupValue: string) {
    return this.quickCodeRepository.find({
      where: { groupCode: groupValue },
      order: { id: 'ASC' },
    });
  }

  // 删除快码
  async deleteQuickCode(id: number) {
    const quickCode = await this.quickCodeRepository.findOneBy({ id });
    if (!quickCode) {
      throw new NotFoundException('快码不存在');
    }

    await this.quickCodeRepository.delete(id);
  }

  // 查找所有 按钮id排序
  async findAll(): Promise<QuickCode[]> {
    return this.quickCodeRepository.find({
      order: { id: 'ASC' }, // 按 ID 排序
    });
  }
  // 查询单个
  async findOne(id: number): Promise<QuickCode> {
    const QuickCode = await this.quickCodeRepository.findOneBy({ id });
    if (!QuickCode) {
      throw new NotFoundException(`分类 ID ${id} 不存在`);
    }
    return QuickCode;
  }


  async create(dto: QuickCode): Promise<QuickCode> {
    // 1. 检查 value 唯一性
    const exists = await this.quickCodeRepository.findOneBy({
      value: dto.value,
    });
    if (exists) {
      throw new BadRequestException('分类已存在');
    }

    let parentPath = '';
    if (dto.pid) {
      const parent = await this.quickCodeRepository.findOneBy({ id: dto.pid });
      if (!parent) {
        throw new BadRequestException('父级分类不存在');
      }
      parentPath = parent.path || `/${parent.id}`;
    }

    // 2. 构建 path：根节点 /1，子节点 /1/3，孙节点 /1/3/7
    const path = dto.pid ? `${parentPath}/${dto.value}` : `${dto.value}`;
    // 注意：此时还不知道新 id，先用占位符

    // 3. 先保存获取 id
    const QuickCode = this.quickCodeRepository.create({
      ...dto,
      pid: dto.pid || null,
      path: '', // 临时空
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    const saved = await this.quickCodeRepository.save(QuickCode);
    // 4. 用真实 id 更新 path
    const finalPath = path.replace(/\$\{id\}/g, saved.id.toString());
    saved.path = finalPath;

    return this.quickCodeRepository.save(saved); // 再次保存 path
  }

  async findTree(): Promise<QuickCodeTreeItem[]> {
    const allQuickCode = await this.quickCodeRepository.find({
      order: { id: 'ASC' },
    });

    // 转为 Map 提升查找效率
    const QuickCodeMap = new Map<number, QuickCodeTreeItem>();
    allQuickCode.forEach((cat: QuickCodeItem) => {
      QuickCodeMap.set(cat.id, {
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

    const root: QuickCodeTreeItem[] = [];

    QuickCodeMap.forEach((item: QuickCodeTreeItem) => {
      if (item.pid === null || item.pid === undefined) {
        root.push(item);
      } else {
        const parent = QuickCodeMap.get(item.pid);
        if (parent && parent.children) {
          parent.children.push(item);
        }
        // 如果父级不存在（脏数据），可选择忽略或报错
      }
    });

    // 递归移除空 children 数组（可选）
    const removeEmptyChildren = (items: QuickCodeTreeItem[]) => {
      items.forEach((item: QuickCodeTreeItem) => {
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
    return this.quickCodeRepository.find({
      where: {
        path: Like(`${path}%`), // ✅ 匹配以 "company" 开头的 path
      },
    });
  }
  /**
   * 更新分类（支持修改 value、pid、label 等）
   */
  async update(updateDto: Partial<QuickCode>): Promise<QuickCode> {
    // 1. 获取原分类
    const existing = await this.quickCodeRepository.findOneBy({ id: updateDto.id });
    if (!existing) {
      throw new NotFoundException(`分类 ID ${updateDto.id} 不存在`);
    }
    console.log(updateDto, existing);
    if (updateDto.value !== existing.value) {
      throw new BadRequestException('不能修改快码值');
    }

    // 3. 如果 pid 被修改，校验新父级是否存在
    let newPid = existing.pid;
    if (updateDto.pid !== undefined && updateDto.pid !== existing.pid) {
      if (updateDto.pid === null || updateDto.pid === 0) {
        newPid = null;
      } else {
        const parent = await this.quickCodeRepository.findOneBy({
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
    const saved = await this.quickCodeRepository.save(updatedData);

    // 6. 【关键】如果 value 或 pid 改变，必须重建当前节点及所有子节点的 path
    if (updateDto.pid !== undefined && updateDto.pid !== existing.pid) {
      await this.rebuildPathAndChildren(saved);
    }

    return saved;
  }

  private async rebuildPathAndChildren(QuickCode: QuickCode): Promise<void> {
    // Step 1: 重新计算当前节点的 path
    let newPath = '';
    if (QuickCode.pid) {
      const parent = await this.quickCodeRepository.findOneBy({
        id: QuickCode.pid,
      });
      if (parent) {
        newPath = `${parent.path}/${QuickCode.value}`;
      } else {
        newPath = `/${QuickCode.value}`; // 父级被删？降级为根
      }
    } else {
      newPath = `/${QuickCode.value}`;
    }

    // Step 2: 更新当前节点 path
    await this.quickCodeRepository.update(QuickCode.id, { path: newPath });

    // Step 3: 递归更新所有子节点
    const children = await this.quickCodeRepository.find({
      where: { pid: QuickCode.id },
    });

    for (const child of children) {
      // 临时更新 child 的 path（基于新父 path）
      child.path = `${newPath}/${child.value}`;
      await this.quickCodeRepository.save(child);
      // 递归处理孙子
      await this.rebuildPathAndChildren(child);
    }
  }

  /**
 * 根据 ID 查询快码组（用于缓存清除前获取 groupValue）
 */
  async findGroupById(id: number): Promise<QuickCodeGroup> {
    const group = await this.quickCodeGroupRepository.findOneBy({ id });
    if (!group) {
      throw new NotFoundException(`快码组 ID ${id} 不存在`);
    }
    return group;
  }

  
}
