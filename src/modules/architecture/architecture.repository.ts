// architecture.repository.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In, DeepPartial } from 'typeorm';
import { Architecture } from './entities/architecture.entity';
import { ArchitectureUser } from './entities/architecture-user.entity';
import { CreateArchitectureDto } from './dto/architecture.dto';

/**
 * 组织架构仓储层：封装 Architecture / ArchitectureUser 的数据访问、
 * 建表/改列、跨表事务（建节点/删节点/设置负责人）。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class ArchitectureRepository {
  private readonly logger = new Logger(ArchitectureRepository.name);

  constructor(
    @InjectRepository(Architecture)
    private readonly architectureRepo: Repository<Architecture>,
    @InjectRepository(ArchitectureUser)
    private readonly userRepo: Repository<ArchitectureUser>,
    private readonly dataSource: DataSource,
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
  // Architecture 节点
  // ============================================================

  findById(id: string): Promise<Architecture | null> {
    return this.architectureRepo.findOneBy({ id });
  }

  /** 全量（create_time 升序，管理端树） */
  findAllAscByCreateTime(): Promise<Architecture[]> {
    return this.architectureRepo.find({ order: { createTime: 'ASC' } });
  }

  /** 全量（默认序，客户端树） */
  findAll(): Promise<Architecture[]> {
    return this.architectureRepo.find();
  }

  countChildrenByParentId(parentId: string): Promise<number> {
    return this.architectureRepo.count({ where: { parentId } });
  }

  saveNode(node: Architecture): Promise<Architecture> {
    return this.architectureRepo.save(node);
  }

  /** 更新节点 ownerId（负责人变更/移除时同步） */
  updateOwnerId(id: string, ownerId: string | null) {
    return this.architectureRepo.update({ id }, { ownerId });
  }

  // ============================================================
  // ArchitectureUser 成员
  // ============================================================

  findEnabledByUserId(userId: string): Promise<ArchitectureUser[]> {
    return this.userRepo.find({ where: { userId, enabled: 'Y' } });
  }

  findEnabledByArchitectureAndUsers(
    architectureId: string,
    userIds: string[],
  ): Promise<ArchitectureUser[]> {
    if (userIds.length === 0) return Promise.resolve([]);
    return this.userRepo.find({
      where: { architectureId, userId: In(userIds) },
    });
  }

  findEnabledMember(
    architectureId: string,
    userId: string,
  ): Promise<ArchitectureUser | null> {
    return this.userRepo.findOneBy({ architectureId, userId, enabled: 'Y' });
  }

  createMember(partial: DeepPartial<ArchitectureUser>): ArchitectureUser {
    return this.userRepo.create(partial);
  }

  saveMembers(members: ArchitectureUser[]): Promise<ArchitectureUser[]> {
    return this.userRepo.save(members);
  }

  deleteMember(architectureId: string, userId: string) {
    return this.userRepo.delete({ architectureId, userId });
  }

  /** 架构成员分页（join User 信息） */
  findMembersWithUser(
    architectureId: string,
    skip: number,
    take: number,
  ): Promise<[ArchitectureUser[], number]> {
    return this.userRepo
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
      .take(take)
      .getManyAndCount();
  }

  /** 批量查询架构成员数（防 N+1） */
  async getMemberCounts(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = await this.userRepo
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

  // ============================================================
  // 跨表事务
  // ============================================================

  /** 创建架构事务：插入节点 + 可选登记 owner 成员 */
  async createNodeTx(dto: CreateArchitectureDto): Promise<Architecture> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const node = queryRunner.manager.create(Architecture, {
        name: dto.name,
        parentId: dto.parentId || null,
        desc: dto.desc || '',
        avatar: dto.avatar || '',
        ownerId: dto.ownerId || null,
      });
      const saved = await queryRunner.manager.save(node);

      if (dto.ownerId) {
        await queryRunner.manager.save(
          queryRunner.manager.create(ArchitectureUser, {
            architectureId: saved.id,
            userId: dto.ownerId,
            role: 'owner',
            enabled: 'Y',
          }),
        );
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

  /** 删除架构事务：级联删成员记录 + 删节点 */
  async deleteNodeTx(id: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.delete(ArchitectureUser, {
        architectureId: id,
      });
      await queryRunner.manager.delete(Architecture, id);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /** 设置 / 取消负责人事务：同一架构最多一个 owner，同步节点 ownerId */
  async setMemberRoleTx(
    architectureId: string,
    userId: string,
    role: 'owner' | 'admin' | 'member',
    row: ArchitectureUser,
  ): Promise<void> {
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
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
