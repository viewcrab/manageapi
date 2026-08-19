import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Brackets } from 'typeorm';
import { Family } from './entities/family.entity';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';
import {
  CreateFamilyDto,
  FamilyResponseDto,
  AuditMemberDto,
} from './dto/family.dto';
import { plainToInstance } from 'class-transformer';
import { getTimeInt } from '@app/utils';

@Injectable()
export class FamilyService {
  constructor(
    @InjectRepository(Family)
    private familyRepository: Repository<Family>,
    @InjectRepository(FamilyMember)
    private familyMemberRepository: Repository<FamilyMember>,
    private dataSource: DataSource,
  ) {}

  async create(dto: CreateFamilyDto): Promise<Family> {
    const existing = await this.familyRepository.findOne({
      where: { familyName: dto.familyName },
    });
    if (existing) {
      throw new ConflictException('家庭名称已存在');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const family = this.familyRepository.create({
        familyName: dto.familyName,
        desc: dto.desc || '',
        avatar: dto.avatar || '',
        ownerId: dto.ownerId,
      });

      const savedFamily = await queryRunner.manager.save(family);

      const familyMember = this.familyMemberRepository.create({
        userId: dto.ownerId,
        familyId: savedFamily.id,
        role: 'owner',
        status: MemberStatus.APPROVED,
      });
      await queryRunner.manager.save(familyMember);

      await queryRunner.commitTransaction();
      return savedFamily;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ============================================================
  // ✅ 优化：批量查询家庭成员数量（修复 N+1 问题）
  // ============================================================

  async findAllWithOwner(page: number, pageSize: number, keyword?: string) {
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    const queryBuilder = this.familyRepository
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
      return {
        list: [],
        total,
        page,
        pageSize,
      };
    }

    // ============================================================
    // ✅ 修复 N+1 查询：批量查询所有家庭的成员数量
    // ============================================================
    const familyIds = families.map((f) => f.id);

    // 方案一：使用 TypeORM QueryBuilder 批量查询成员数
    const memberCounts = await this.familyMemberRepository
      .createQueryBuilder('member')
      .select('member.familyId', 'familyId')
      .addSelect('COUNT(*)', 'count')
      .where('member.familyId IN (:...familyIds)', { familyIds })
      .andWhere('member.status = :status', { status: MemberStatus.APPROVED })
      .groupBy('member.familyId')
      .getRawMany();

    // 建立 Map：familyId -> memberCount
    const memberCountMap = new Map<string, number>();
    for (const row of memberCounts) {
      memberCountMap.set(row.familyId, parseInt(row.count, 10));
    }

    // 将成员数量附加到每个家庭
    const list = families.map((family) => {
      const familyDto = plainToInstance(FamilyResponseDto, family);
      return {
        ...familyDto,
        memberCount: memberCountMap.get(family.id) || 0,
      };
    });

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 方案二：使用原生 SQL 批量查询成员数（性能更优）
   */
  async findAllWithOwnerRaw(page: number, pageSize: number, keyword?: string) {
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    // 1. 查询家庭列表
    let query = `
      SELECT 
        f.id,
        f.family_name,
        f.desc,
        f.avatar,
        f.create_time,
        u.id AS owner_id,
        u.name AS owner_name,
        u.nickname AS owner_nickname,
        u.user_code AS owner_user_code,
        u.avatar AS owner_avatar
      FROM family f
      LEFT JOIN user u ON f.owner_id = u.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (keyword) {
      query += ` AND (LOWER(f.family_name) LIKE LOWER(?) OR LOWER(f.desc) LIKE LOWER(?))`;
      const searchKeyword = `%${keyword.trim()}%`;
      params.push(searchKeyword, searchKeyword);
    }

    query += ` ORDER BY f.create_time DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, skip);

    const families = await this.dataSource.query(query, params);

    if (families.length === 0) {
      return {
        list: [],
        total: 0,
        page,
        pageSize,
      };
    }

    // 2. 查询总数
    let countQuery = `SELECT COUNT(*) AS total FROM family f WHERE 1=1`;
    const countParams: any[] = [];
    if (keyword) {
      countQuery += ` AND (LOWER(f.family_name) LIKE LOWER(?) OR LOWER(f.desc) LIKE LOWER(?))`;
      const searchKeyword = `%${keyword.trim()}%`;
      countParams.push(searchKeyword, searchKeyword);
    }
    const countResult = await this.dataSource.query(countQuery, countParams);
    const total = parseInt(countResult[0]?.total || '0', 10);

    // 3. 批量查询成员数
    const familyIds = families.map((f: any) => f.id);
    const memberCountQuery = `
      SELECT 
        family_id,
        COUNT(*) AS count
      FROM family_member
      WHERE family_id IN (${familyIds.map(() => '?').join(',')})
        AND status = ?
      GROUP BY family_id
    `;
    const memberCounts = await this.dataSource.query(memberCountQuery, [
      ...familyIds,
      MemberStatus.APPROVED,
    ]);

    const memberCountMap = new Map<string, number>();
    for (const row of memberCounts) {
      memberCountMap.set(row.family_id, parseInt(row.count, 10));
    }

    // 4. 组装返回数据
    const list = families.map((family: any) => ({
      id: family.id,
      familyName: family.family_name,
      desc: family.desc,
      avatar: family.avatar,
      createTime: family.create_time,
      memberCount: memberCountMap.get(family.id) || 0,
      owner: {
        id: family.owner_id,
        name: family.owner_name,
        nickname: family.owner_nickname,
        userCode: family.owner_user_code,
        avatar: family.owner_avatar,
      },
    }));

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  // ============================================================
  // 以下方法保持不变
  // ============================================================

  async applyToFamily(userId: string, familyId: string): Promise<void> {
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    if (family.ownerId === userId) {
      throw new BadRequestException('你已是该家庭的家主，无需申请');
    }

    const existing = await this.familyMemberRepository.findOneBy({
      userId,
      familyId,
    });

    if (existing) {
      if (existing.status === MemberStatus.APPROVED) {
        throw new BadRequestException('你已经是该家庭成员');
      }
      if (existing.status === MemberStatus.PENDING) {
        throw new BadRequestException('你已提交申请，请勿重复操作');
      }
      if (existing.status === MemberStatus.DISABLED) {
        throw new BadRequestException('你已经被该家庭拉入黑名单，不能申请');
      }
      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException('你已经被邀请加入该家庭，请点击同意即可加入');
      }

      existing.status = MemberStatus.PENDING;
      await this.familyMemberRepository.save(existing);
      return;
    }

    const application = this.familyMemberRepository.create({
      userId,
      familyId,
      status: MemberStatus.PENDING,
    });
    await this.familyMemberRepository.save(application);
  }

  async inviteToFamily(userId: string, familyId: string): Promise<void> {
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    if (family.ownerId === userId) {
      throw new BadRequestException('不能邀请家主加入家庭');
    }

    const existing = await this.familyMemberRepository.findOneBy({
      userId,
      familyId,
    });

    if (existing) {
      if (existing.status === MemberStatus.APPROVED) {
        throw new BadRequestException('该用户已经是该家庭成员');
      }
      if (existing.status === MemberStatus.PENDING) {
        throw new BadRequestException('该用户已经申请加入该家庭，请审核一下');
      }
      if (existing.status === MemberStatus.DISABLED) {
        throw new BadRequestException('该用户已经被该家庭拉入黑名单，不能申请');
      }
      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException('该用户已经被邀请加入该家庭，等待用户同意');
      }

      existing.status = MemberStatus.PENDING;
      await this.familyMemberRepository.save(existing);
      return;
    }

    const application = this.familyMemberRepository.create({
      userId,
      familyId,
      status: MemberStatus.INVITE,
    });
    await this.familyMemberRepository.save(application);
  }

  async batchInviteToFamily(
    userIds: string[],
    familyId: string,
  ): Promise<{ success: boolean; message: string }> {
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const validUserIds = userIds.filter((userId) => userId !== family.ownerId);
    if (validUserIds.length === 0) {
      return { success: false, message: '没有有效的用户可以邀请' };
    }

    const results: Array<{
      userId: string;
      success: boolean;
      message: string;
    }> = [];

    for (const userId of validUserIds) {
      try {
        const existing = await this.familyMemberRepository.findOneBy({
          userId,
          familyId,
        });

        if (existing) {
          if (existing.status === MemberStatus.APPROVED) {
            results.push({
              userId,
              success: false,
              message: '该用户已经是该家庭成员',
            });
            continue;
          }
          if (existing.status === MemberStatus.PENDING) {
            results.push({
              userId,
              success: false,
              message: '该用户已经申请加入该家庭，请审核一下',
            });
            continue;
          }
          if (existing.status === MemberStatus.DISABLED) {
            results.push({
              userId,
              success: false,
              message: '该用户已经被该家庭拉入黑名单，不能申请',
            });
            continue;
          }
          if (existing.status === MemberStatus.INVITE) {
            results.push({
              userId,
              success: false,
              message: '该用户已经被邀请加入该家庭，等待用户同意',
            });
            continue;
          }

          existing.status = MemberStatus.PENDING;
          await this.familyMemberRepository.save(existing);
          results.push({ userId, success: true, message: '邀请成功' });
        } else {
          const application = this.familyMemberRepository.create({
            userId,
            familyId,
            status: MemberStatus.INVITE,
          });
          await this.familyMemberRepository.save(application);
          results.push({ userId, success: true, message: '邀请成功' });
        }
      } catch (error) {
        results.push({ userId, success: false, message: '邀请失败' });
      }
    }

    const successCount = results.filter((r) => r.success).length;
    return {
      success: successCount > 0,
      message: `成功邀请 ${successCount} 位用户，失败 ${results.length - successCount} 位用户`,
    };
  }

  async getFamilyMembers(familyId: string, status?: number) {
    const queryBuilder = this.familyMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.familyId = :familyId', { familyId });

    if (status !== undefined) {
      queryBuilder.andWhere('member.status = :status', { status });
    }

    const members = await queryBuilder
      .select([
        'member.id',
        'member.familyId',
        'member.userId',
        'member.status',
        'member.role',
        'member.desc',
        'member.appliedTime',
        'member.approvedTime',
        'user.id',
        'user.userCode',
        'user.name',
        'user.nickname',
        'user.avatar',
        'user.mobile',
      ])
      .orderBy('member.appliedTime', 'DESC')
      .getMany();

    return members.map((m) => ({
      id: m.id,
      familyId: m.familyId,
      userId: m.userId,
      status: m.status,
      role: m.role,
      desc: m.desc,
      appliedTime: m.appliedTime,
      approvedTime: m.approvedTime,
      name: m.user?.name,
      nickname: m.user?.nickname,
      avatar: m.user?.avatar,
      mobile: m.user?.mobile,
    }));
  }

  async auditMember(
    dto: AuditMemberDto,
    operatorId?: string,
  ): Promise<{ success: boolean; message: string }> {
    const { memberId, status, desc } = dto;

    const member = await this.familyMemberRepository.findOne({
      where: { id: memberId },
      relations: ['family'],
    });

    if (!member) {
      throw new NotFoundException('成员记录不存在');
    }

    const family = await this.familyRepository.findOneBy({
      id: member.familyId,
    });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const isOwner = family.ownerId === operatorId;

    const operatorMember = await this.familyMemberRepository.findOneBy({
      familyId: member.familyId,
      userId: operatorId,
      status: MemberStatus.APPROVED,
    });
    const isAdmin =
      operatorMember &&
      (operatorMember.role === 'admin' || operatorMember.role === 'owner');

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('只有家主或管理员可以审核成员');
    }

    if (status === 1) {
      member.status = MemberStatus.APPROVED;
      member.approvedTime = getTimeInt();
      member.desc = desc || '审核通过';
    } else if (status === 2) {
      member.status = MemberStatus.REJECTED;
      member.rejectedTime = getTimeInt();
      member.desc = desc || '审核未通过';
    }

    await this.familyMemberRepository.save(member);

    return {
      success: true,
      message: status === 1 ? '审核通过' : '已拒绝',
    };
  }

  async removeMember(
    familyId: string,
    memberId: string,
    operatorId?: string,
  ): Promise<{ success: boolean; message: string }> {
    const member = await this.familyMemberRepository.findOne({
      where: { id: memberId, familyId },
      relations: ['family'],
    });

    if (!member) {
      throw new NotFoundException('成员记录不存在');
    }

    if (member.userId === operatorId) {
      throw new ForbiddenException('不能移除自己，如需退出请使用退出功能');
    }

    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const isOwner = family.ownerId === operatorId;

    const operatorMember = await this.familyMemberRepository.findOneBy({
      familyId,
      userId: operatorId,
      status: MemberStatus.APPROVED,
    });
    const isAdmin =
      operatorMember &&
      (operatorMember.role === 'admin' || operatorMember.role === 'owner');

    if (member.role === 'owner') {
      throw new ForbiddenException('不能移除家主');
    }

    if (member.role === 'admin' && !isOwner) {
      throw new ForbiddenException('只有家主可以移除管理员');
    }

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('只有家主或管理员可以移除成员');
    }

    member.status = MemberStatus.QUIT;
    member.desc = '被管理员移除';
    await this.familyMemberRepository.save(member);

    return {
      success: true,
      message: '移除成功',
    };
  }
}