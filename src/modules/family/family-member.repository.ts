// modules/family/family-member.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';

/**
 * 家庭成员仓储层：封装 FamilyMember 实体的数据访问。
 */
@Injectable()
export class FamilyMemberRepository {
  constructor(
    @InjectRepository(FamilyMember)
    private readonly repo: Repository<FamilyMember>,
  ) {}

  /** 按 ID 查询（relations 可按需加载 family/user 关联） */
  findById(id: string, relations: string[] = []): Promise<FamilyMember | null> {
    return this.repo.findOne({ where: { id }, relations });
  }

  /** 按 用户 + 家庭 查询成员关系 */
  findByUserAndFamily(
    userId: string,
    familyId: string,
  ): Promise<FamilyMember | null> {
    return this.repo.findOneBy({ userId, familyId });
  }

  /** 批量查询多个用户在指定家庭的成员关系（IN 查询），避免批量邀请/审核时 N+1 逐条查询 */
  async findByFamilyAndUsers(
    familyId: string,
    userIds: string[],
  ): Promise<FamilyMember[]> {
    if (userIds.length === 0) {
      return [];
    }
    return this.repo
      .createQueryBuilder('member')
      .where('member.familyId = :familyId', { familyId })
      .andWhere('member.userId IN (:...userIds)', { userIds })
      .getMany();
  }

  /** 按 家庭 + 用户 + 状态 查询成员关系（用于校验操作人权限；userId 可为 undefined，TypeORM 会忽略该条件） */
  findByFamilyAndUser(
    familyId: string,
    userId: string | undefined,
    status: MemberStatus,
  ): Promise<FamilyMember | null> {
    return this.repo.findOneBy({ familyId, userId, status });
  }

  /** 构造未持久化的 FamilyMember 实例 */
  create(entityLike: DeepPartial<FamilyMember>): FamilyMember {
    return this.repo.create(entityLike);
  }

  /** 保存成员关系 */
  save(member: FamilyMember): Promise<FamilyMember> {
    return this.repo.save(member);
  }

  /** 家庭成员列表（带 user 关联，可选按状态过滤）。逻辑从 service.getFamilyMembers 下沉 */
  async getMembers(familyId: string, status?: number) {
    const queryBuilder = this.repo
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
}
