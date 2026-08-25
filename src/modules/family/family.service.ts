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
import { FamilyMemberRepository } from './family-member.repository';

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

  async getFamilyMembers(familyId: string, status?: number) {
    return this.familyMemberRepository.getMembers(familyId, status);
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
