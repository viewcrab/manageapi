// modules/family/family.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Brackets } from 'typeorm';
import { Family } from './entities/family.entity';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';
import { CreateFamilyDto } from './dto/family.dto';
import { plainToInstance } from 'class-transformer';
import { FamilyResponseDto } from './dto/family.dto';

/**
 * 家庭仓储层：封装 Family 实体的数据访问（含跨实体事务与成员数批量统计）。
 */
@Injectable()
export class FamilyRepository {
  constructor(
    @InjectRepository(Family)
    private readonly repo: Repository<Family>,
    private readonly dataSource: DataSource,
  ) {}

  /** 按 ID 查询 */
  findById(id: string): Promise<Family | null> {
    return this.repo.findOneBy({ id });
  }

  /** 按家庭名称查询（创建前查重） */
  findByName(familyName: string): Promise<Family | null> {
    return this.repo.findOne({ where: { familyName } });
  }

  /** 构造未持久化的 Family 实例 */
  create(entityLike: Partial<Family>): Family {
    return this.repo.create(entityLike);
  }

  /** 保存家庭 */
  save(family: Family): Promise<Family> {
    return this.repo.save(family);
  }

  /**
   * 创建家庭 + 家主成员记录（同一事务）。
   * 原 createQueryRunner 手写事务改为 DataSource.transaction 语义化写法，行为等价。
   */
  async createWithOwner(dto: CreateFamilyDto): Promise<Family> {
    return this.dataSource.transaction(async (manager) => {
      const family = manager.create(Family, {
        familyName: dto.familyName,
        desc: dto.desc || '',
        avatar: dto.avatar || '',
        ownerId: dto.ownerId,
      });
      const savedFamily = await manager.save(family);

      const familyMember = manager.create(FamilyMember, {
        userId: dto.ownerId,
        familyId: savedFamily.id,
        role: 'owner',
        status: MemberStatus.APPROVED,
      });
      await manager.save(familyMember);

      return savedFamily;
    });
  }

  /**
   * 分页家庭列表（带 owner 关联 + 成员数批量统计，防 N+1）。
   * 逻辑从 family.service.findAllWithOwner 下沉。
   */
  async findAllWithOwner(page: number, pageSize: number, keyword?: string) {
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    const queryBuilder = this.repo
      .createQueryBuilder('family')
      .leftJoinAndSelect('family.owner', 'owner')
      .select([
        'family.id',
        'family.familyName',
        'family.desc',
        'family.avatar',
        'family.createTime',
        'owner.id',
        'owner.name',
        'owner.nickname',
        'owner.userCode',
        'owner.avatar',
      ]);

    if (keyword) {
      const searchKeyword = `%${keyword.trim()}%`;
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(family.familyName) LIKE LOWER(:keyword)', {
            keyword: searchKeyword,
          }).orWhere('LOWER(family.desc) LIKE LOWER(:keyword)', {
            keyword: searchKeyword,
          });
        }),
      );
    }

    const [families, total] = await queryBuilder
      .skip(skip)
      .take(take)
      .getManyAndCount();

    if (families.length === 0) {
      return { list: [], total, page, pageSize };
    }

    // 批量查询所有家庭的成员数量（修复 N+1）
    const familyIds = families.map((f) => f.id);
    const memberCounts = await this.dataSource
      .getRepository(FamilyMember)
      .createQueryBuilder('member')
      .select('member.familyId', 'familyId')
      .addSelect('COUNT(*)', 'count')
      .where('member.familyId IN (:...familyIds)', { familyIds })
      .andWhere('member.status = :status', { status: MemberStatus.APPROVED })
      .groupBy('member.familyId')
      .getRawMany();

    const memberCountMap = new Map<string, number>();
    for (const row of memberCounts) {
      memberCountMap.set(row.familyId, parseInt(row.count, 10));
    }

    const list = families.map((family) => {
      const familyDto = plainToInstance(FamilyResponseDto, family);
      return {
        ...familyDto,
        memberCount: memberCountMap.get(family.id) || 0,
      };
    });

    return { list, total, page, pageSize };
  }
}
