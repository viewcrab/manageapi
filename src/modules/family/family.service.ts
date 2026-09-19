// modules/family/family.service.ts
import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Family } from './entities/family.entity';
import { MemberStatus } from './entities/family.member.entity';
import { CreateFamilyDto, AuditMemberDto } from './dto/family.dto';
import { getTimeInt } from '@app/utils';
import { FamilyRepository } from './family.repository';
import {
  FamilyMemberRepository,
  FamilyMemberRow,
} from './family-member.repository';
import {
  FamilyMemberRowVo,
  FamilyMemberVo,
  MyFamilyVo,
} from './vo/family.vo';

/** 「我的家庭」里成员的展示顺序：家主 → 管理员 → 普通成员 */
const ROLE_ORDER: Record<FamilyMemberVo['role'], number> = {
  owner: 0,
  admin: 1,
  member: 2,
};

@Injectable()
export class FamilyService {
  constructor(
    // ✅ Repository 模式：只依赖仓储层，不再直接操作 TypeORM Repository / DataSource
    private readonly familyRepository: FamilyRepository,
    private readonly familyMemberRepository: FamilyMemberRepository,
  ) {}

  async create(dto: CreateFamilyDto): Promise<Family> {
    const existing = await this.familyRepository.findByName(dto.familyName);
    if (existing) {
      throw new ConflictException('家庭名称已存在');
    }

    // 创建家庭 + 家主成员记录，事务由仓储层管理
    return this.familyRepository.createWithOwner(dto);
  }

  // ============================================================
  // ✅ 优化：批量查询家庭成员数量（修复 N+1 问题）
  // ============================================================

  async findAllWithOwner(page: number, pageSize: number, keyword?: string) {
    return this.familyRepository.findAllWithOwner(page, pageSize, keyword);
  }

  // ============================================================
  // 以下方法保持不变
  // ============================================================

  async applyToFamily(userId: string, familyId: string): Promise<void> {
    const family = await this.familyRepository.findById(familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    if (family.ownerId === userId) {
      throw new BadRequestException('你已是该家庭的家主，无需申请');
    }

    const existing = await this.familyMemberRepository.findByUserAndFamily(
      userId,
      familyId,
    );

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
        throw new BadRequestException(
          '你已经被邀请加入该家庭，请点击同意即可加入',
        );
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
    const family = await this.familyRepository.findById(familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    if (family.ownerId === userId) {
      throw new BadRequestException('不能邀请家主加入家庭');
    }

    const existing = await this.familyMemberRepository.findByUserAndFamily(
      userId,
      familyId,
    );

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
        throw new BadRequestException(
          '该用户已经被邀请加入该家庭，等待用户同意',
        );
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
    const family = await this.familyRepository.findById(familyId);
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

    // ✅ 批量查询已存在的成员关系，避免对 N 个用户逐条 find 的 N+1 查询
    const existingMembers =
      await this.familyMemberRepository.findByFamilyAndUsers(
        familyId,
        validUserIds,
      );
    const existingMap = new Map(
      existingMembers.map((m) => [m.userId, m] as const),
    );

    for (const userId of validUserIds) {
      try {
        const existing = existingMap.get(userId);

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
      } catch {
        results.push({ userId, success: false, message: '邀请失败' });
      }
    }

    const successCount = results.filter((r) => r.success).length;
    return {
      success: successCount > 0,
      message: `成功邀请 ${successCount} 位用户，失败 ${results.length - successCount} 位用户`,
    };
  }

  /**
   * 家庭成员列表（带审核态与操作权限）。
   *
   * canAudit / canRemove 由服务端算：前端拿不到自己的 userId（宿主注入的 window.APP
   * 里只有 userCode/userName），让它自己推导「我是不是管理员」等于把 auditMember /
   * removeMember 的判定规则复制一份到前端，两处必然漂移。判定逻辑与那两个方法保持一致。
   *
   * ⚠️ 这里**不做归属拦截**：vite-react-admin 后台会用任意 familyId 查成员，
   * 后台账号并不属于被查的家庭。加 isMe/canAudit/canRemove 只是补语义，不构成访问控制 ——
   * 「任何登录用户都能读别家成员名单（含手机号）」这个越权仍在，需单独一轮收紧。
   */
  async getFamilyMembers(
    familyId: string,
    status?: number,
    operatorId?: string,
  ): Promise<FamilyMemberRowVo[]> {
    const rows = await this.familyMemberRepository.getMembers(familyId, status);
    const { isOwner, isAdmin } = await this.resolveOperatorRole(
      familyId,
      operatorId,
    );
    const canManage = isOwner || isAdmin;

    return rows.map((row) => ({
      memberId: row.id,
      userId: row.userId,
      role: row.role,
      isMe: !!operatorId && row.userId === operatorId,
      isOwner: row.role === 'owner',
      displayName: this.displayName(row),
      nickname: row.nickname,
      avatar: row.avatar,
      mobile: row.mobile,
      approvedTime: row.approvedTime,
      status: row.status,
      desc: row.desc,
      appliedTime: row.appliedTime,
      // 已通过的成员不需要再审；只有待审核/邀请中才有可审的动作
      canAudit:
        canManage &&
        (row.status === MemberStatus.PENDING ||
          row.status === MemberStatus.INVITE),
      canRemove:
        canManage &&
        row.userId !== operatorId &&
        row.role !== 'owner' &&
        !(row.role === 'admin' && !isOwner),
    }));
  }

  /**
   * 「我加入的家庭」：家庭 + 已通过成员。
   *
   * 家庭的入选条件是并集（我是 APPROVED 成员 ∪ 我是家主），成员列表则只列 APPROVED。
   * 这样「家主但成员行缺失/被改坏」的脏数据下，家主仍能看到自己的家庭 ——
   * 此时 myMemberId 为 null，前端据此只显示管理入口。
   */
  async getMyFamilies(userId: string): Promise<MyFamilyVo[]> {
    if (!userId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }

    const families = await this.familyRepository.findMineWithOwner(userId);
    if (families.length === 0) {
      return [];
    }

    // 一次 IN 查完全部家庭的成员，避免逐个家庭 getMembers 的 N+1
    const rows = await this.familyMemberRepository.findApprovedByFamilyIds(
      families.map((family) => family.id),
    );
    const rowsByFamily = new Map<string, FamilyMemberRow[]>();
    for (const row of rows) {
      const list = rowsByFamily.get(row.familyId);
      if (list) {
        list.push(row);
      } else {
        rowsByFamily.set(row.familyId, [row]);
      }
    }

    return families.map((family) => {
      const memberRows = rowsByFamily.get(family.id) ?? [];
      const members = memberRows.map((row) =>
        this.toMemberVo(row, family.ownerId, userId),
      );

      // 兜脏数据：家主一定有成员行（createWithOwner 建的），但历史上没有约束保证。
      // 缺了就把家主本人补上，否则他打开家庭账本会看不到自己。
      if (
        family.ownerId &&
        !members.some((m) => m.userId === family.ownerId)
      ) {
        members.push({
          memberId: '',
          userId: family.ownerId,
          role: 'owner',
          isMe: family.ownerId === userId,
          isOwner: true,
          displayName:
            family.owner?.nickname?.trim() ||
            family.owner?.name?.trim() ||
            family.owner?.userCode?.trim() ||
            '家主',
          nickname: family.owner?.nickname ?? null,
          avatar: family.owner?.avatar ?? null,
          mobile: null,
          approvedTime: null,
        });
      }

      const mine = memberRows.find((row) => row.userId === userId);
      return {
        id: family.id,
        familyName: family.familyName,
        avatar: family.avatar ?? null,
        desc: family.desc ?? null,
        ownerId: family.ownerId,
        role: family.ownerId === userId ? 'owner' : (mine?.role ?? 'member'),
        isOwner: family.ownerId === userId,
        myMemberId: mine?.id ?? null,
        memberCount: members.length,
        members: members.sort(
          (a, b) =>
            ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
            (a.approvedTime ?? 0) - (b.approvedTime ?? 0),
        ),
      };
    });
  }

  /**
   * 家庭账本口径：校验申请人属于该家庭，返回账单归属的 userId 集合。
   *
   * 这是整个家庭账本的**唯一鉴权入口** —— 前端只能传 familyId，绝不能传 userIds：
   * 直接接受一组 userId 等于把「读谁的账」交给客户端决定，任何登录用户都能拉全站账单。
   * 所以 userIds 只作为仓储层方法参数传递，永远无法从请求体进来。
   *
   * 返回集合里的成员状态口径收敛在下面这一处查询（findApprovedByFamilyIds 只看 APPROVED）。
   * 将来若要改成「含已退出成员的历史账」，只动那里。
   */
  async listFamilyBillingUserIds(
    familyId: string,
    requesterId: string,
  ): Promise<string[]> {
    if (!requesterId) {
      throw new BadRequestException('用户信息缺失，请重新登录');
    }

    const family = await this.familyRepository.findById(familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const requesterMember =
      await this.familyMemberRepository.findByFamilyAndUser(
        familyId,
        requesterId,
        MemberStatus.APPROVED,
      );
    if (!requesterMember && family.ownerId !== requesterId) {
      throw new ForbiddenException('你不是该家庭成员，无法查看家庭账本');
    }

    const rows = await this.familyMemberRepository.findApprovedByFamilyIds([
      familyId,
    ]);
    // 并上申请人自己：兜「家主但成员行缺失」的脏数据，否则家主打开家庭账本看不到自己的账
    return [...new Set([...rows.map((row) => row.userId), requesterId])];
  }

  /**
   * 主动退出家庭。
   *
   * removeMember 明确把「移除自己」挡掉了并让去用「退出功能」，但那个功能此前并不存在 ——
   * 成员加入后没有任何退路。状态用 LEFT（枚举里注释就是「已退出」），
   * 与 removeMember 用的 QUIT（被移除）区分开，便于日后审计。
   */
  async quitFamily(
    userId: string,
    familyId: string,
  ): Promise<{ success: boolean; message: string }> {
    const family = await this.familyRepository.findById(familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    if (family.ownerId === userId) {
      throw new BadRequestException('你是该家庭的家主，不能退出家庭');
    }

    const member = await this.familyMemberRepository.findByFamilyAndUser(
      familyId,
      userId,
      MemberStatus.APPROVED,
    );
    if (!member) {
      throw new BadRequestException('你不是该家庭成员');
    }

    member.status = MemberStatus.LEFT;
    member.desc = '主动退出家庭';
    await this.familyMemberRepository.save(member);

    return { success: true, message: '已退出家庭' };
  }

  /** 操作人在该家庭里的角色（判定口径与 auditMember / removeMember 一致，勿各写一份） */
  private async resolveOperatorRole(
    familyId: string,
    operatorId?: string,
  ): Promise<{ isOwner: boolean; isAdmin: boolean }> {
    if (!operatorId) {
      return { isOwner: false, isAdmin: false };
    }
    const family = await this.familyRepository.findById(familyId);
    const isOwner = !!family && family.ownerId === operatorId;
    const member = await this.familyMemberRepository.findByFamilyAndUser(
      familyId,
      operatorId,
      MemberStatus.APPROVED,
    );
    const isAdmin =
      !!member && (member.role === 'admin' || member.role === 'owner');
    return { isOwner, isAdmin };
  }

  /** 成员展示名：服务端算一次，避免前端各写一份兜底口径 */
  private displayName(row: {
    nickname?: string | null;
    name?: string | null;
    userCode?: string | null;
    mobile?: string | null;
  }): string {
    return (
      row.nickname?.trim() ||
      row.name?.trim() ||
      row.userCode?.trim() ||
      row.mobile?.trim() ||
      '成员'
    );
  }

  /** 家庭成员行 → 对外 VO（isMe / isOwner / displayName 都在这里定口径） */
  private toMemberVo(
    row: FamilyMemberRow,
    ownerId: string,
    viewerId: string,
  ): FamilyMemberVo {
    return {
      memberId: row.id,
      userId: row.userId,
      role: row.role,
      isMe: row.userId === viewerId,
      isOwner: row.userId === ownerId,
      displayName: this.displayName(row),
      nickname: row.nickname,
      avatar: row.avatar,
      mobile: row.mobile,
      approvedTime: row.approvedTime,
    };
  }

  async auditMember(
    dto: AuditMemberDto,
    operatorId?: string,
  ): Promise<{ success: boolean; message: string }> {
    const { memberId, status, desc } = dto;

    const member = await this.familyMemberRepository.findById(memberId, [
      'family',
    ]);

    if (!member) {
      throw new NotFoundException('成员记录不存在');
    }

    const family = await this.familyRepository.findById(member.familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const isOwner = family.ownerId === operatorId;

    const operatorMember =
      await this.familyMemberRepository.findByFamilyAndUser(
        member.familyId,
        operatorId,
        MemberStatus.APPROVED,
      );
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
    const member = await this.familyMemberRepository.findById(memberId, [
      'family',
    ]);

    if (!member || member.familyId !== familyId) {
      throw new NotFoundException('成员记录不存在');
    }

    if (member.userId === operatorId) {
      throw new ForbiddenException('不能移除自己，如需退出请使用退出功能');
    }

    const family = await this.familyRepository.findById(familyId);
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    const isOwner = family.ownerId === operatorId;

    const operatorMember =
      await this.familyMemberRepository.findByFamilyAndUser(
        familyId,
        operatorId,
        MemberStatus.APPROVED,
      );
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
