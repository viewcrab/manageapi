// modules/family/family-member.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';

/**
 * 家庭成员列表的投影结果（getMembers / findApprovedByFamilyIds 共用同一种形状）。
 * user 关联为 LEFT JOIN，所以 user 侧字段可能为 null（脏数据 / 用户被物理删除）。
 */
export interface FamilyMemberRow {
  id: string;
  familyId: string;
  userId: string;
  status: MemberStatus;
  role: 'member' | 'admin' | 'owner';
  desc: string | null;
  appliedTime: number;
  approvedTime: number | null;
  name: string | null;
  nickname: string | null;
  avatar: string | null;
  mobile: string | null;
  /** 账号 —— 昵称/姓名都为空时用它当展示名兜底（投影里本来就有，只是以前没映射出来） */
  userCode: string | null;
}

/**
 * 成员列表的显式投影清单。
 *
 * ⚠️ 抽成常量是为了让 getMembers 与 findApprovedByFamilyIds **共用同一份清单**：
 * QueryBuilder 的 `.select()` 是显式投影，漏列不会报错、只会读回 null
 * （本仓库 billing.findList 已经在这一点上踩过坑）。新增字段时改这里一处即可。
 */
const MEMBER_USER_SELECT = [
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
];

/** 把带上 user 关联的 FamilyMember 拍平成 FamilyMemberRow（两处查询共用，避免口径漂移） */
function toMemberRow(m: FamilyMember): FamilyMemberRow {
  return {
    id: m.id,
    familyId: m.familyId,
    userId: m.userId,
    status: m.status,
    role: m.role,
    desc: m.desc,
    appliedTime: m.appliedTime,
    approvedTime: m.approvedTime,
    name: m.user?.name ?? null,
    nickname: m.user?.nickname ?? null,
    avatar: m.user?.avatar ?? null,
    mobile: m.user?.mobile ?? null,
    userCode: m.user?.userCode ?? null,
  };
}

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
  async getMembers(
    familyId: string,
    status?: number,
  ): Promise<FamilyMemberRow[]> {
    const queryBuilder = this.repo
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.familyId = :familyId', { familyId });

    if (status !== undefined) {
      queryBuilder.andWhere('member.status = :status', { status });
    }

    const members = await queryBuilder
      .select(MEMBER_USER_SELECT)
      .orderBy('member.appliedTime', 'DESC')
      .getMany();

    return members.map(toMemberRow);
  }

  /**
   * 批量查多个家庭的「已通过」成员（带 user 关联）。
   *
   * 供 GET /api/family/mine 用：一次 IN 查询拿全我现在所在的每个家庭的成员，
   * 避免对每个家庭逐条 getMembers 的 N+1。
   * 与 findByFamilyAndUsers 同样的约定：入参为空直接短路，不产生 `IN ()` 这种非法 SQL。
   */
  async findApprovedByFamilyIds(
    familyIds: string[],
  ): Promise<FamilyMemberRow[]> {
    if (familyIds.length === 0) {
      return [];
    }

    const members = await this.repo
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.familyId IN (:...familyIds)', { familyIds })
      .andWhere('member.status = :status', { status: MemberStatus.APPROVED })
      .select(MEMBER_USER_SELECT)
      .orderBy('member.approvedTime', 'ASC')
      .getMany();

    return members.map(toMemberRow);
  }
}
