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
    // 👈 注入
  ) {}
  async create(dto: CreateFamilyDto): Promise<Family> {
    // ✅ 可选：检查家庭名称是否已存在（全局唯一 or 用户唯一）
    const existing = await this.familyRepository.findOne({
      where: { familyName: dto.familyName },
    });
    if (existing) {
      throw new ConflictException('家庭名称已存在');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    // 创建家庭实体
    const family = this.familyRepository.create({
      familyName: dto.familyName,
      desc: dto.desc || '',
      avatar: dto.avatar || '',
      ownerId: dto.ownerId,
    });

    const savedFamily = await queryRunner.manager.save(family);
    // 保存到数据库
    const familyMember = this.familyMemberRepository.create({
      userId: dto.ownerId,
      familyId: savedFamily.id,
      role: 'owner',
      status: 1,
    });
    await queryRunner.manager.save(familyMember);
    await queryRunner.commitTransaction();
    return savedFamily;
  }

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

    // ✅ 添加模糊搜索条件（如果 keyword 存在）
    if (keyword) {
      const searchKeyword = `%${keyword.trim()}%`; // %张% → 匹配包含“张”的字符串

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

    const list = plainToInstance(FamilyResponseDto, families);

    return {
      list,
      total,
      page,
      pageSize,
    };
  }
  // 申请加入家庭
  async applyToFamily(userId: string, familyId: string): Promise<void> {
    // 1. 检查家庭是否存在
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 2. 不能申请加入自己创建的家庭（可选规则）
    if (family.ownerId === userId) {
      throw new BadRequestException('你已是该家庭的家主，无需申请');
    }

    // 3. 检查是否已申请或已加入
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
        throw new BadRequestException('你已经被该家庭拉入黑名单, 不能申请');
      }

      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException(
          '你已经被邀请加入该家庭, 请点击同意即可加入',
        );
      }

      // 如果是 rejected，允许重新申请 → 可更新状态为 pending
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

  // 邀请用户加入家庭
  async inviteToFamily(userId: string, familyId: string): Promise<void> {
    // 1. 检查家庭是否存在
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 2. 不能申请加入自己创建的家庭（可选规则）
    if (family.ownerId === userId) {
      throw new BadRequestException('不能邀请家主加入家庭');
    }

    // 3. 检查是否已申请或已加入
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
        throw new BadRequestException('该用户已经被该家庭拉入黑名单, 不能申请');
      }

      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException('该用已经被邀请加入该家庭, 等待用户同意');
      }

      // 如果是 rejected，允许重新申请 → 可更新状态为 pending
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

  // 批量邀请用户加入家庭
  async batchInviteToFamily(
    userIds: string[],
    familyId: string,
  ): Promise<{ success: boolean; message: string }> {
    // 1. 检查家庭是否存在
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 2. 过滤掉家主
    const validUserIds = userIds.filter((userId) => userId !== family.ownerId);
    if (validUserIds.length === 0) {
      return { success: false, message: '没有有效的用户可以邀请' };
    }

    // 3. 批量处理邀请
    const results: Array<{
      userId: string;
      success: boolean;
      message: string;
    }> = [];
    for (const userId of validUserIds) {
      try {
        // 检查是否已申请或已加入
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
              message: '该用户已经被该家庭拉入黑名单, 不能申请',
            });
            continue;
          }

          if (existing.status === MemberStatus.INVITE) {
            results.push({
              userId,
              success: false,
              message: '该用已经被邀请加入该家庭, 等待用户同意',
            });
            continue;
          }

          // 如果是 rejected，允许重新申请 → 可更新状态为 pending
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

  // 获取家庭成员列表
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
      name: m.user.name,
      nickname: m.user.nickname,
      avatar: m.user.avatar,
      mobile: m.user.mobile,
    }));
  }

  // 审核家庭成员
  async auditMember(dto: AuditMemberDto, operatorId?: string) {
    const { memberId, status, desc } = dto;

    // 1. 查找成员记录
    const member = await this.familyMemberRepository.findOne({
      where: { id: memberId },
      relations: ['family'],
    });

    if (!member) {
      throw new NotFoundException('成员记录不存在');
    }

    // 2. 检查操作人权限（只有家主或管理员可以审核）
    const family = await this.familyRepository.findOneBy({
      id: member.familyId,
    });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 检查是否是家主
    const isOwner = family.ownerId === operatorId;

    // 检查是否是管理员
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

    // 3. 更新状态
    if (status === 1) {
      // 通过
      member.status = MemberStatus.APPROVED;
      member.approvedTime = getTimeInt();
      member.desc = desc || '审核通过';
    } else if (status === 2) {
      // 拒绝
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

  // 从家庭中移除成员
  async removeMember(
    familyId: string,
    memberId: string,
    operatorId?: string,
  ): Promise<{ success: boolean; message: string }> {
    // 1. 查找成员记录
    const member = await this.familyMemberRepository.findOne({
      where: { id: memberId, familyId },
      relations: ['family'],
    });

    if (!member) {
      throw new NotFoundException('成员记录不存在');
    }

    // 2. 不能移除自己
    if (member.userId === operatorId) {
      throw new ForbiddenException('不能移除自己，如需退出请使用退出功能');
    }

    // 3. 检查操作人权限
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 家主可以移除任何人
    const isOwner = family.ownerId === operatorId;

    // 管理员可以移除普通成员
    const operatorMember = await this.familyMemberRepository.findOneBy({
      familyId,
      userId: operatorId,
      status: MemberStatus.APPROVED,
    });
    const isAdmin =
      operatorMember &&
      (operatorMember.role === 'admin' || operatorMember.role === 'owner');

    // 不能移除家主
    if (member.role === 'owner') {
      throw new ForbiddenException('不能移除家主');
    }

    // 被移除的是管理员，只有家主可以操作
    if (member.role === 'admin' && !isOwner) {
      throw new ForbiddenException('只有家主可以移除管理员');
    }

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('只有家主或管理员可以移除成员');
    }

    // 4. 执行移除（软删除，将状态改为已退出）
    member.status = MemberStatus.QUIT;
    member.desc = '被管理员移除';
    await this.familyMemberRepository.save(member);

    return {
      success: true,
      message: '移除成功',
    };
  }
}
