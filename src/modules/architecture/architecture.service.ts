import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In } from 'typeorm';
import { Architecture } from './entities/architecture.entity';
import { ArchitectureUser } from './entities/architecture-user.entity';
import { CreateArchitectureDto, UpdateArchitectureDto } from './dto/architecture.dto';
import { getTimeInt } from '@app/utils';

export interface ArchitectureTreeNode {
  id: string;
  name: string;
  parentId: string | null;
  ownerId: string | null;
  avatar?: string;
  desc?: string;
  createTime?: number;
  updateTime?: number;
  memberCount: number;
  children: ArchitectureTreeNode[];
}

@Injectable()
export class ArchitectureService {
  private readonly logger = new Logger(ArchitectureService.name);

  constructor(
    @InjectRepository(Architecture)
    private architectureRepository: Repository<Architecture>,
    @InjectRepository(ArchitectureUser)
    private architectureUserRepository: Repository<ArchitectureUser>,
    private dataSource: DataSource,
  ) {}

  // ============================================================
  // 建表 / 改列（幂等，不依赖 synchronize）：ownerId 可空
  // ============================================================

  async ensureArchitectureTables() {
    // 兜底建表（ownerId 可空，负责人可选）
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`architecture\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`name\` VARCHAR(100) NOT NULL,
        \`parentId\` VARCHAR(255) NULL,
        \`ownerId\` VARCHAR(255) NULL,
        \`avatar\` VARCHAR(255) NULL,
        \`desc\` VARCHAR(500) NULL,
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await this.ensureOwnerIdNullable();
    this.logger.log('Ensured architecture table (architecture)');
  }

  /** 幂等：将 owner_id 列改为可空（负责人可选，创建时不再默认设负责人） */
  private async ensureOwnerIdNullable() {
    const rows: any[] = await this.dataSource.query(
      `SELECT column_name, is_nullable FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'architecture'
         AND column_name IN ('ownerId', 'owner_id')`,
    );
    for (const row of rows) {
      if (row.is_nullable === 'NO') {
        await this.dataSource.query(
          `ALTER TABLE \`architecture\` MODIFY COLUMN \`${row.column_name}\` VARCHAR(255) NULL`,
        );
        this.logger.log(
          `[ensureOwnerIdNullable] architecture.${row.column_name} set nullable`,
        );
      }
    }
  }

  // ============================================================
  // 创建架构：仅插入节点，不默认设负责人；成员通过“添加成员”加入
  // 若 dto.ownerId 显式指定负责人，则同时登记为 owner 成员（可选）
  // ============================================================
  async create(dto: CreateArchitectureDto): Promise<Architecture> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const node = this.architectureRepository.create({
        name: dto.name,
        parentId: dto.parentId || null,
        desc: dto.desc || '',
        avatar: dto.avatar || '',
        ownerId: dto.ownerId || null,
      });
      const saved = await queryRunner.manager.save(node);

      if (dto.ownerId) {
        const member = this.architectureUserRepository.create({
          architectureId: saved.id,
          userId: dto.ownerId,
          role: 'owner',
          enabled: 'Y',
        });
        await queryRunner.manager.save(member);
      }

      await queryRunner.commitTransaction();
      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ============================================================
  // 更新架构：防环（parentId 不能指向自身或后代）
  // ============================================================
  async update(dto: UpdateArchitectureDto): Promise<{ success: boolean; message: string }> {
    const node = await this.architectureRepository.findOneBy({ id: dto.id });
    if (!node) {
      throw new NotFoundException('架构不存在');
    }

    if (dto.parentId !== undefined && dto.parentId !== node.parentId) {
      if (dto.parentId === dto.id) {
        throw new BadRequestException('父架构不能是自身');
      }
      if (await this.isCycle(dto.id, dto.parentId)) {
        throw new BadRequestException('不能将架构移动到其子节点下');
      }
      node.parentId = dto.parentId || null;
    }
    if (dto.name !== undefined) node.name = dto.name;
    if (dto.desc !== undefined) node.desc = dto.desc;
    if (dto.avatar !== undefined) node.avatar = dto.avatar;
    node.updateTime = getTimeInt();

    await this.architectureRepository.save(node);
    return { success: true, message: '更新成功' };
  }

  // ============================================================
  // 删除架构：有子节点拒绝；无子节点事务级联删除成员记录
  // ============================================================
  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const node = await this.architectureRepository.findOneBy({ id });
    if (!node) {
      throw new NotFoundException('架构不存在');
    }

    const childCount = await this.architectureRepository.count({
      where: { parentId: id },
    });
    if (childCount > 0) {
      throw new BadRequestException('请先删除该架构下的子架构');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.delete(ArchitectureUser, { architectureId: id });
      await queryRunner.manager.delete(Architecture, id);
      await queryRunner.commitTransaction();
      return { success: true, message: '删除成功' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ============================================================
  // 全量架构树（管理端）
  // ============================================================
  async getTree(keyword?: string): Promise<ArchitectureTreeNode[]> {
    const all = await this.architectureRepository.find({
      order: { createTime: 'ASC' },
    });
    const allMap = new Map<string, Architecture>(all.map((n) => [n.id, n]));

    let includeSet: Set<string> | undefined;
    if (keyword && keyword.trim()) {
      includeSet = new Set<string>();
      const kw = keyword.trim().toLowerCase();
      all.forEach((n) => {
        if (n.name && n.name.toLowerCase().includes(kw)) {
          includeSet!.add(n.id);
          let cur = n.parentId;
          while (cur) {
            includeSet!.add(cur);
            cur = allMap.get(cur)?.parentId ?? null;
          }
        }
      });
      if (includeSet.size === 0) return [];
    }

    const memberCounts = await this.getMemberCounts(
      Array.from(includeSet ?? all.map((n) => n.id)),
    );
    const nodes = all.map((n) => this.toTreeNode(n, memberCounts.get(n.id) || 0));
    return this.buildTree(nodes, includeSet);
  }

  // ============================================================
  // 我的架构树（客户端）：用户所在节点 + 祖先链，剪枝
  // ============================================================
  async getMyTree(userId: string): Promise<ArchitectureTreeNode[]> {
    const memberships = await this.architectureUserRepository.find({
      where: { userId, enabled: 'Y' },
    });
    if (memberships.length === 0) return [];

    const myIds = memberships.map((m) => m.architectureId);
    const all = await this.architectureRepository.find();
    const allMap = new Map<string, Architecture>(all.map((n) => [n.id, n]));

    const includeSet = new Set<string>(myIds);
    for (const id of myIds) {
      let cur = allMap.get(id)?.parentId;
      while (cur) {
        includeSet.add(cur);
        cur = allMap.get(cur)?.parentId;
      }
    }

    const memberCounts = await this.getMemberCounts(Array.from(includeSet));
    const nodes = all.map((n) => this.toTreeNode(n, memberCounts.get(n.id) || 0));
    return this.buildTree(nodes, includeSet);
  }

  // ============================================================
  // 架构下成员（分页，join User 信息）
  // ============================================================
  async getMembers(
    architectureId: string,
    page: number,
    pageSize: number,
  ): Promise<{ list: any[]; total: number; page: number; pageSize: number }> {
    const skip = (page - 1) * pageSize;
    const [members, total] = await this.architectureUserRepository
      .createQueryBuilder('au')
      .leftJoinAndSelect('au.user', 'user')
      .where('au.architectureId = :architectureId', { architectureId })
      .andWhere('au.enabled = :enabled', { enabled: 'Y' })
      .select([
        'au.id',
        'au.architectureId',
        'au.userId',
        'au.role',
        'au.createTime',
        'user.id',
        'user.userCode',
        'user.name',
        'user.nickname',
        'user.avatar',
        'user.mobile',
      ])
      .orderBy('au.createTime', 'ASC')
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    const list = members.map((m) => ({
      id: m.id,
      architectureId: m.architectureId,
      userId: m.userId,
      role: m.role,
      createTime: m.createTime,
      userCode: m.user?.userCode,
      name: m.user?.name,
      nickname: m.user?.nickname,
      avatar: m.user?.avatar,
      mobile: m.user?.mobile,
    }));

    return { list, total, page, pageSize };
  }

  // ============================================================
  // 批量添加成员：去重
  // ============================================================
  async assignUsers(
    architectureId: string,
    userIds: string[],
  ): Promise<{ success: boolean; message: string }> {
    const architecture = await this.architectureRepository.findOneBy({
      id: architectureId,
    });
    if (!architecture) {
      throw new NotFoundException('架构不存在');
    }

    // 输入内先去重，再过滤已存在成员，避免同一批次重复插入
    const uniqueIds = Array.from(new Set(userIds));
    const existing = await this.architectureUserRepository.find({
      where: { architectureId, userId: In(uniqueIds) },
    });
    const existingIds = new Set(existing.map((e) => e.userId));

    const toAdd = uniqueIds.filter((uid) => !existingIds.has(uid));
    if (toAdd.length > 0) {
      const rows = toAdd.map((uid) =>
        this.architectureUserRepository.create({
          architectureId,
          userId: uid,
          role: 'member',
          enabled: 'Y',
        }),
      );
      await this.architectureUserRepository.save(rows);
    }

    return {
      success: true,
      message: `成功添加 ${toAdd.length} 位成员${existingIds.size ? `，已跳过 ${existingIds.size} 位已有成员` : ''}`,
    };
  }

  // ============================================================
  // 设置 / 取消成员角色（负责人）：同一架构最多一个 owner
  // ============================================================
  async setMemberRole(
    architectureId: string,
    userId: string,
    role: 'owner' | 'admin' | 'member',
  ): Promise<{ success: boolean; message: string }> {
    const architecture = await this.architectureRepository.findOneBy({
      id: architectureId,
    });
    if (!architecture) {
      throw new NotFoundException('架构不存在');
    }

    const row = await this.architectureUserRepository.findOneBy({
      architectureId,
      userId,
      enabled: 'Y',
    });
    if (!row) {
      throw new NotFoundException('该成员不存在或已被移除');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      if (role === 'owner') {
        // 已有负责人先降级为成员，保证唯一负责人
        await queryRunner.manager.update(
          ArchitectureUser,
          { architectureId, role: 'owner' },
          { role: 'member' },
        );
        row.role = 'owner';
        await queryRunner.manager.save(row);
        // 同步架构节点 ownerId
        await queryRunner.manager.update(
          Architecture,
          { id: architectureId },
          { ownerId: userId },
        );
      } else {
        // 取消负责人：当前正是负责人时，同步清空节点 ownerId
        if (row.role === 'owner') {
          await queryRunner.manager.update(
            Architecture,
            { id: architectureId },
            { ownerId: null },
          );
        }
        row.role = role;
        await queryRunner.manager.save(row);
      }

      await queryRunner.commitTransaction();
      return {
        success: true,
        message: role === 'owner' ? '设置负责人成功' : '已取消负责人',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ============================================================
  // 移除成员：负责人也可移除，移除后清空架构节点 ownerId
  // ============================================================
  async removeUser(
    architectureId: string,
    userId: string,
  ): Promise<{ success: boolean; message: string }> {
    const row = await this.architectureUserRepository.findOneBy({
      architectureId,
      userId,
      enabled: 'Y',
    });
    if (!row) {
      throw new NotFoundException('该成员不存在或已被移除');
    }
    // 按 (architectureId, userId) 组合删除，兜底历史重复记录
    await this.architectureUserRepository.delete({ architectureId, userId });
    if (row.role === 'owner') {
      await this.architectureRepository.update(
        { id: architectureId },
        { ownerId: null },
      );
    }
    return { success: true, message: '移除成功' };
  }

  // ============================================================
  // 工具方法
  // ============================================================

  /** 校验把 id 移动到 parentId 下是否成环（parentId 指向自身或后代） */
  private async isCycle(id: string, parentId: string): Promise<boolean> {
    let cur: string | null = parentId;
    const visited = new Set<string>();
    while (cur) {
      if (cur === id) return true;
      if (visited.has(cur)) return false; // 异常数据保护
      visited.add(cur);
      const node = await this.architectureRepository.findOneBy({ id: cur });
      if (!node) return false;
      cur = node.parentId;
    }
    return false;
  }

  /** 批量查询架构成员数（防 N+1） */
  private async getMemberCounts(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = await this.architectureUserRepository
      .createQueryBuilder('au')
      .select('au.architectureId', 'architectureId')
      .addSelect('COUNT(*)', 'count')
      .where('au.architectureId IN (:...ids)', { ids })
      .andWhere('au.enabled = :enabled', { enabled: 'Y' })
      .groupBy('au.architectureId')
      .getRawMany();

    const map = new Map<string, number>();
    for (const row of rows) {
      map.set(row.architectureId, parseInt(row.count, 10));
    }
    return map;
  }

  private toTreeNode(node: Architecture, memberCount: number): ArchitectureTreeNode {
    return {
      id: node.id,
      name: node.name,
      parentId: node.parentId ?? null,
      ownerId: node.ownerId,
      avatar: node.avatar,
      desc: node.desc,
      createTime: node.createTime,
      updateTime: node.updateTime,
      memberCount,
      children: [],
    };
  }

  /** 内存建树（照 resource.service buildTree 思路），可选 includeSet 剪枝 */
  private buildTree(
    nodes: ArchitectureTreeNode[],
    includeSet?: Set<string>,
  ): ArchitectureTreeNode[] {
    const map = new Map<string, ArchitectureTreeNode>();
    nodes.forEach((n) => map.set(n.id, { ...n, children: [] }));

    const roots: ArchitectureTreeNode[] = [];
    map.forEach((n) => {
      const parent = n.parentId ? map.get(n.parentId) : undefined;
      if (parent) {
        parent.children.push(n);
      } else {
        roots.push(n);
      }
    });

    const filter = (node: ArchitectureTreeNode): ArchitectureTreeNode | null => {
      const children = node.children
        .map((c) => filter(c))
        .filter((c): c is ArchitectureTreeNode => !!c);
      const selfKeep = !includeSet || includeSet.has(node.id);
      if (!selfKeep && children.length === 0) return null;
      return { ...node, children };
    };

    return roots
      .map((r) => filter(r))
      .filter((r): r is ArchitectureTreeNode => !!r);
  }
}
