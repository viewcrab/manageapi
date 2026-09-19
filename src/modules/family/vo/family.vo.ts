// modules/family/vo/family.vo.ts
import { MemberStatus } from '../entities/family.member.entity';

/**
 * 家庭相关接口的出参结构。
 *
 * ⚠️ 刻意**不复用** dto/family.dto.ts 里的 FamilyResponseDto：
 * 那个类的字段名（name / createdAt）和 Family 实体（familyName / createTime）对不上，
 * `plainToInstance` 会静默产出 undefined 而不是报错。新端点一律走这里的显式结构。
 *
 * isMe / isOwner / canAudit / canRemove 一类字段**必须由服务端算**：
 * 微应用前端拿不到自己的 userId（Flutter 宿主注入的 window.APP 里只有 userCode / userName，
 * bridge.ts 没有 getUserId），让前端推「哪个是我」「我能不能操作」等于要它为每个列表
 * 再拉一次 /api/user/message，不划算也不可靠。
 */

/** 家庭成员（列表/账本共用） */
export interface FamilyMemberVo {
  /** family_member.id —— 审核 / 移除操作用的是它，不是 userId */
  memberId: string;
  /** billing.user_id 的取值 —— 「家庭账本」按它做 IN 查询 */
  userId: string;
  role: 'member' | 'admin' | 'owner';
  /** 是不是当前登录用户 */
  isMe: boolean;
  /** 是不是家主 */
  isOwner: boolean;
  /** 展示名：nickname || name || userCode || mobile || '成员'（服务端算一次，前端只做兜底） */
  displayName: string;
  nickname?: string | null;
  avatar?: string | null;
  mobile?: string | null;
  approvedTime?: number | null;
}

/** GET /api/family/mine 的单个家庭 */
export interface MyFamilyVo {
  id: string;
  familyName: string;
  avatar?: string | null;
  desc?: string | null;
  ownerId: string;
  /** 我在这个家庭里的角色（我是家主时恒为 'owner'） */
  role: 'member' | 'admin' | 'owner';
  /** 我是不是家主 */
  isOwner: boolean;
  /**
   * 我在这家的成员行 id。
   * 仅当「我是家主但成员行缺失/非 APPROVED」这种脏数据下为 null —— 前端据此只显示管理入口，
   * 不做「移除自己 / 退出家庭」这类需要成员行的操作。
   */
  myMemberId: string | null;
  /** 已通过成员数（= members.length） */
  memberCount: number;
  /** 仅 APPROVED 成员，家主排首位 */
  members: FamilyMemberVo[];
}

/** GET /api/family/members 的行：在家庭成员基础上补审核态与操作权限 */
export interface FamilyMemberRowVo extends FamilyMemberVo {
  status: MemberStatus;
  desc: string | null;
  appliedTime: number;
  /** 待审核(0) / 邀请中(4) 的行才可能为 true —— 已通过的成员不需要再审核 */
  canAudit: boolean;
  /** 非自己、非家主；且家主可移管理员、管理员不能移管理员 */
  canRemove: boolean;
}
