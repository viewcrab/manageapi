// modules/family/family.service.spec.ts
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'mock_nanoid_16'),
}));

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-1234'),
}));
import { Test, TestingModule } from '@nestjs/testing';
import { FamilyService } from './family.service';
import { FamilyRepository } from './family.repository';
import { FamilyMemberRepository } from './family-member.repository';
import { MemberStatus } from './entities/family.member.entity';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

describe('FamilyService', () => {
  let service: FamilyService;
  let mockFamilyRepository: any;
  let mockFamilyMemberRepository: any;

  const mockFamily = {
    id: 'family_123',
    familyName: '测试家庭',
    ownerId: 'user_123',
    avatar: '',
    desc: '',
    createTime: 1234567890,
    updateTime: 1234567890,
  };

  const mockMember = {
    id: 'member_123',
    familyId: 'family_123',
    userId: 'user_456',
    status: MemberStatus.PENDING,
    role: 'member',
    enabled: 'Y',
  };

  beforeEach(async () => {
    mockFamilyRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createWithOwner: jest.fn(),
      findAllWithOwner: jest.fn(),
      findMineWithOwner: jest.fn(),
    };

    mockFamilyMemberRepository = {
      findById: jest.fn(),
      findByUserAndFamily: jest.fn(),
      findByFamilyAndUsers: jest.fn(),
      findByFamilyAndUser: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      getMembers: jest.fn(),
      findApprovedByFamilyIds: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FamilyService,
        {
          provide: FamilyRepository,
          useValue: mockFamilyRepository,
        },
        {
          provide: FamilyMemberRepository,
          useValue: mockFamilyMemberRepository,
        },
      ],
    }).compile();

    service = module.get<FamilyService>(FamilyService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('应该创建家庭', async () => {
      const dto = {
        familyName: '新家庭',
        ownerId: 'user_123',
        desc: '',
        avatar: '',
      };

      mockFamilyRepository.findByName.mockResolvedValue(null);
      mockFamilyRepository.createWithOwner.mockResolvedValue(mockFamily);

      const result = await service.create(dto);

      expect(result).toBeDefined();
      expect(mockFamilyRepository.createWithOwner).toHaveBeenCalled();
    });

    it('家庭名称已存在时应该抛出异常', async () => {
      const dto = {
        familyName: '测试家庭',
        ownerId: 'user_123',
        desc: '',
        avatar: '',
      };

      mockFamilyRepository.findByName.mockResolvedValue(mockFamily);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('applyToFamily', () => {
    it('应该申请加入家庭', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue(null);
      mockFamilyMemberRepository.create.mockReturnValue(mockMember);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);

      await expect(
        service.applyToFamily('user_456', 'family_123'),
      ).resolves.not.toThrow();
    });

    it('已经是家庭成员时应该抛出异常', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.APPROVED,
      });

      await expect(
        service.applyToFamily('user_456', 'family_123'),
      ).rejects.toThrow();
    });

    it('家庭不存在时应该抛出异常', async () => {
      mockFamilyRepository.findById.mockResolvedValue(null);

      await expect(
        service.applyToFamily('user_456', 'not_exist'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getFamilyMembers', () => {
    it('应该返回家庭成员列表', async () => {
      const mockMembers = [
        {
          id: 'member_1',
          familyId: 'family_123',
          userId: 'user_1',
          status: 1,
          role: 'owner',
          user: { id: 'user_1', name: '家主', avatar: '' },
        },
        {
          id: 'member_2',
          familyId: 'family_123',
          userId: 'user_2',
          status: 1,
          role: 'member',
          user: { id: 'user_2', name: '成员', avatar: '' },
        },
      ];

      mockFamilyMemberRepository.getMembers.mockResolvedValue(mockMembers);

      const result = await service.getFamilyMembers('family_123');

      expect(result).toBeDefined();
      expect(result.length).toBe(2);
    });
  });

  describe('findAllWithOwner', () => {
    it('委托仓储层返回分页列表', async () => {
      mockFamilyRepository.findAllWithOwner.mockResolvedValue({
        list: [mockFamily],
        total: 1,
        page: 1,
        pageSize: 10,
      });
      const result = await service.findAllWithOwner(1, 10, '测试');
      expect(mockFamilyRepository.findAllWithOwner).toHaveBeenCalledWith(
        1,
        10,
        '测试',
      );
      expect(result.total).toBe(1);
    });
  });

  describe('applyToFamily 补充分支', () => {
    it('家主申请自己抛出 BadRequest', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      await expect(
        service.applyToFamily('user_123', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('已提交 PENDING 申请时重复提交抛出 BadRequest', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.PENDING,
      });
      await expect(
        service.applyToFamily('user_456', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('被拉黑 DISABLED 时抛出 BadRequest', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.DISABLED,
      });
      await expect(
        service.applyToFamily('user_456', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('已收到邀请 INVITE 时提示先同意', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.INVITE,
      });
      await expect(
        service.applyToFamily('user_456', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('REJECTED 后重新申请转为 PENDING', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.REJECTED,
      });
      mockFamilyMemberRepository.save.mockResolvedValue({});
      await service.applyToFamily('user_456', 'family_123');
      expect(mockFamilyMemberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MemberStatus.PENDING }),
      );
    });
  });

  describe('inviteToFamily', () => {
    it('家庭不存在抛出 NotFound', async () => {
      mockFamilyRepository.findById.mockResolvedValue(null);
      await expect(
        service.inviteToFamily('user_456', 'not_exist'),
      ).rejects.toThrow(NotFoundException);
    });

    it('邀请家主抛出 BadRequest', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      await expect(
        service.inviteToFamily('user_123', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('新成员创建 INVITE 记录', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue(null);
      mockFamilyMemberRepository.create.mockReturnValue(mockMember);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);
      await service.inviteToFamily('user_456', 'family_123');
      expect(mockFamilyMemberRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ status: MemberStatus.INVITE }),
      );
    });

    it('已受邀用户重复邀请抛出 BadRequest', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByUserAndFamily.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.INVITE,
      });
      await expect(
        service.inviteToFamily('user_456', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('batchInviteToFamily', () => {
    it('家庭不存在抛出 NotFound', async () => {
      mockFamilyRepository.findById.mockResolvedValue(null);
      await expect(
        service.batchInviteToFamily(['user_1'], 'nope'),
      ).rejects.toThrow(NotFoundException);
    });

    it('全部为目标家主时返回失败', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      const result = await service.batchInviteToFamily(
        ['user_123'],
        'family_123',
      );
      expect(result.success).toBe(false);
    });

    it('批量邀请部分成功返回统计（一次批量查询去重，无 N+1）', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUsers.mockResolvedValue([
        { ...mockMember, userId: 'user_2', status: MemberStatus.APPROVED },
      ]);
      mockFamilyMemberRepository.create.mockReturnValue(mockMember);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);

      const result = await service.batchInviteToFamily(
        ['user_1', 'user_2'],
        'family_123',
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('成功邀请 1 位用户');
      // 只触发一次批量查询，而非逐用户 find
      expect(
        mockFamilyMemberRepository.findByFamilyAndUsers,
      ).toHaveBeenCalledWith('family_123', ['user_1', 'user_2']);
      expect(
        mockFamilyMemberRepository.findByUserAndFamily,
      ).not.toHaveBeenCalled();
    });
  });

  describe('auditMember', () => {
    it('成员记录不存在抛出 NotFound', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(null);
      await expect(
        service.auditMember({ memberId: 'm1', status: 1 }, 'user_123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('家庭不存在抛出 NotFound', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(mockMember);
      mockFamilyRepository.findById.mockResolvedValue(null);
      await expect(
        service.auditMember({ memberId: 'm1', status: 1 }, 'user_123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('非家主/管理员审核抛出 Forbidden', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(mockMember);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue(null);
      await expect(
        service.auditMember({ memberId: 'm1', status: 1 }, 'user_999'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('管理员审核通过', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(mockMember);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        role: 'admin',
      });
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);
      const result = await service.auditMember(
        { memberId: 'm1', status: 1 },
        'user_456',
      );
      expect(result.message).toBe('审核通过');
      expect(mockFamilyMemberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MemberStatus.APPROVED }),
      );
    });

    it('家主拒绝申请', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(mockMember);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);
      const result = await service.auditMember(
        { memberId: 'm1', status: 2 },
        'user_123',
      );
      expect(result.message).toBe('已拒绝');
      expect(mockFamilyMemberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MemberStatus.REJECTED }),
      );
    });
  });

  describe('removeMember', () => {
    it('成员不存在或不属于该家庭抛出 NotFound', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(null);
      await expect(
        service.removeMember('family_123', 'm1', 'user_123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('移除自己抛出 Forbidden', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue({
        ...mockMember,
        userId: 'user_123',
      });
      await expect(
        service.removeMember('family_123', 'm1', 'user_123'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('不能移除家主', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue({
        ...mockMember,
        role: 'owner',
      });
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        role: 'admin',
      });
      await expect(
        service.removeMember('family_123', 'm1', 'user_456'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('非家主不能移除管理员', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue({
        ...mockMember,
        role: 'admin',
      });
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        role: 'admin',
      });
      await expect(
        service.removeMember('family_123', 'm1', 'user_456'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('家主移除普通成员成功', async () => {
      mockFamilyMemberRepository.findById.mockResolvedValue(mockMember);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);
      const result = await service.removeMember('family_123', 'm1', 'user_123');
      expect(result.success).toBe(true);
      expect(mockFamilyMemberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MemberStatus.QUIT }),
      );
    });
  });

  // ============================================================
  // 家庭账本（本次新增）
  // ============================================================

  /** 仓储层 findApprovedByFamilyIds 返回的行形状（FamilyMemberRow） */
  function memberRow(over: Record<string, any> = {}) {
    return {
      id: 'member_row',
      familyId: 'family_123',
      userId: 'user_row',
      status: MemberStatus.APPROVED,
      role: 'member',
      desc: null,
      appliedTime: 1000,
      approvedTime: 2000,
      name: null,
      nickname: null,
      avatar: null,
      mobile: null,
      userCode: null,
      ...over,
    };
  }

  describe('getMyFamilies', () => {
    it('家庭口径：一次 IN 查完全部成员，按家庭分组并给成员打 isMe/isOwner', async () => {
      mockFamilyRepository.findMineWithOwner.mockResolvedValue([mockFamily]);
      mockFamilyMemberRepository.findApprovedByFamilyIds.mockResolvedValue([
        memberRow({ id: 'm_owner', userId: 'user_123', role: 'owner' }),
        memberRow({ id: 'm_2', userId: 'user_456', role: 'member' }),
      ]);

      const result = await service.getMyFamilies('user_456');

      // 只发一次成员查询，不是逐家庭 getMembers
      expect(
        mockFamilyMemberRepository.findApprovedByFamilyIds,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockFamilyMemberRepository.findApprovedByFamilyIds,
      ).toHaveBeenCalledWith(['family_123']);
      expect(mockFamilyMemberRepository.getMembers).not.toHaveBeenCalled();

      expect(result).toHaveLength(1);
      expect(result[0].memberCount).toBe(2);
      expect(result[0].isOwner).toBe(false);
      expect(result[0].role).toBe('member');
      expect(result[0].myMemberId).toBe('m_2');
      expect(result[0].members[0]).toMatchObject({
        userId: 'user_123',
        isOwner: true,
        isMe: false,
      });
      expect(result[0].members[1]).toMatchObject({
        userId: 'user_456',
        isOwner: false,
        isMe: true,
      });
    });

    it('脏数据兜底：家主没有成员行时仍能看到家庭，并把家主补进成员列表', async () => {
      mockFamilyRepository.findMineWithOwner.mockResolvedValue([
        {
          ...mockFamily,
          owner: { id: 'user_123', name: '老蓝', nickname: '蓝' } as any,
        },
      ]);
      mockFamilyMemberRepository.findApprovedByFamilyIds.mockResolvedValue([]);

      const result = await service.getMyFamilies('user_123');

      expect(result[0].isOwner).toBe(true);
      expect(result[0].myMemberId).toBeNull();
      expect(result[0].memberCount).toBe(1);
      expect(result[0].members[0]).toMatchObject({
        userId: 'user_123',
        role: 'owner',
        isMe: true,
        isOwner: true,
        displayName: '蓝',
      });
    });

    it('没有家庭时短路，不再查成员', async () => {
      mockFamilyRepository.findMineWithOwner.mockResolvedValue([]);

      await expect(service.getMyFamilies('user_456')).resolves.toEqual([]);
      expect(
        mockFamilyMemberRepository.findApprovedByFamilyIds,
      ).not.toHaveBeenCalled();
    });

    it('userId 缺失抛出 BadRequest', async () => {
      await expect(service.getMyFamilies('')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('listFamilyBillingUserIds', () => {
    it('已通过成员：返回成员 userId 集合（含自己）', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.APPROVED,
      });
      mockFamilyMemberRepository.findApprovedByFamilyIds.mockResolvedValue([
        memberRow({ userId: 'user_123' }),
        memberRow({ userId: 'user_456' }),
      ]);

      const ids = await service.listFamilyBillingUserIds(
        'family_123',
        'user_456',
      );

      expect(ids).toEqual(['user_123', 'user_456']);
    });

    it('非成员抛 Forbidden，且不查成员列表（越权用例）', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue(null);

      await expect(
        service.listFamilyBillingUserIds('family_123', 'user_stranger'),
      ).rejects.toThrow(ForbiddenException);
      expect(
        mockFamilyMemberRepository.findApprovedByFamilyIds,
      ).not.toHaveBeenCalled();
    });

    it('家主即使成员行缺失也放行（并把自己并进集合）', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue(null);
      mockFamilyMemberRepository.findApprovedByFamilyIds.mockResolvedValue([
        memberRow({ userId: 'user_456' }),
      ]);

      const ids = await service.listFamilyBillingUserIds(
        'family_123',
        'user_123',
      );

      expect(ids).toContain('user_123');
      expect(ids).toEqual(['user_456', 'user_123']);
    });

    it('家庭不存在抛 NotFound', async () => {
      mockFamilyRepository.findById.mockResolvedValue(null);

      await expect(
        service.listFamilyBillingUserIds('nope', 'user_123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('userId 缺失抛 BadRequest', async () => {
      await expect(
        service.listFamilyBillingUserIds('family_123', ''),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('quitFamily', () => {
    it('成员退出置为 LEFT，并记明原因', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      const member = { ...mockMember, status: MemberStatus.APPROVED };
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue(member);
      mockFamilyMemberRepository.save.mockResolvedValue(member);

      const result = await service.quitFamily('user_456', 'family_123');

      expect(result.success).toBe(true);
      expect(mockFamilyMemberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: MemberStatus.LEFT,
          desc: '主动退出家庭',
        }),
      );
    });

    it('家主不能退出家庭', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);

      await expect(
        service.quitFamily('user_123', 'family_123'),
      ).rejects.toThrow(BadRequestException);
      expect(mockFamilyMemberRepository.save).not.toHaveBeenCalled();
    });

    it('不是成员时不能退出', async () => {
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue(null);

      await expect(
        service.quitFamily('user_stranger', 'family_123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('家庭不存在抛 NotFound', async () => {
      mockFamilyRepository.findById.mockResolvedValue(null);

      await expect(
        service.quitFamily('user_456', 'nope'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getFamilyMembers 权限语义', () => {
    const rows = [
      memberRow({ id: 'm_owner', userId: 'user_123', role: 'owner' }),
      memberRow({ id: 'm_admin', userId: 'user_777', role: 'admin' }),
      memberRow({
        id: 'm_pending',
        userId: 'user_456',
        status: MemberStatus.PENDING,
      }),
    ];

    it('家主：可审待审核行，可移普通成员，不可移自己/家主', async () => {
      mockFamilyMemberRepository.getMembers.mockResolvedValue(rows);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);

      const result = await service.getFamilyMembers(
        'family_123',
        undefined,
        'user_123',
      );

      const byId = new Map(result.map((r) => [r.userId, r]));
      expect(byId.get('user_123')).toMatchObject({
        isMe: true,
        isOwner: true,
        // 已通过的行不需要再审（也不该审自己）
        canAudit: false,
        canRemove: false, // 不能移除自己
      });
      expect(byId.get('user_456')).toMatchObject({
        isMe: false,
        canAudit: true,
        canRemove: true,
      });
      expect(byId.get('user_777')).toMatchObject({
        isMe: false,
        // 已通过成员不需要再审
        canAudit: false,
        canRemove: true, // 家主可移管理员
      });
    });

    it('普通成员：任何行都没有审核/移除权限', async () => {
      mockFamilyMemberRepository.getMembers.mockResolvedValue(rows);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        role: 'member',
      });

      const result = await service.getFamilyMembers(
        'family_123',
        undefined,
        'user_456',
      );

      expect(result.every((r) => !r.canAudit && !r.canRemove)).toBe(true);
    });

    it('管理员：可审可移普通成员，但不能移管理员', async () => {
      mockFamilyMemberRepository.getMembers.mockResolvedValue(rows);
      mockFamilyRepository.findById.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findByFamilyAndUser.mockResolvedValue({
        role: 'admin',
      });

      const result = await service.getFamilyMembers(
        'family_123',
        undefined,
        'user_777',
      );

      const byId = new Map(result.map((r) => [r.userId, r]));
      expect(byId.get('user_777')).toMatchObject({
        isMe: true,
        canRemove: false, // 不能移除自己
      });
      expect(byId.get('user_456')).toMatchObject({
        canAudit: true,
        canRemove: true,
      });
      // 管理员不能移管理员
      expect(byId.get('user_123')).toMatchObject({ canRemove: false });
    });

    it('未登录态（不传 operatorId）：全部权限为 false，仍然返回列表', async () => {
      mockFamilyMemberRepository.getMembers.mockResolvedValue(rows);

      const result = await service.getFamilyMembers('family_123');

      expect(result).toHaveLength(3);
      expect(result.every((r) => !r.isMe && !r.canAudit && !r.canRemove)).toBe(
        true,
      );
      // 没有操作人时不该去查「我的角色」
      expect(
        mockFamilyMemberRepository.findByFamilyAndUser,
      ).not.toHaveBeenCalled();
    });

    it('displayName 兜底顺序：昵称 → 姓名 → 账号 → 手机号', async () => {
      mockFamilyMemberRepository.getMembers.mockResolvedValue([
        memberRow({ nickname: ' 小小 ', name: '大名' }),
        memberRow({ nickname: '  ', name: ' 张三 ' }),
        memberRow({ userCode: 'u0007' }),
        memberRow({ mobile: '13800000000' }),
        memberRow({}),
      ]);

      const result = await service.getFamilyMembers('family_123');

      expect(result.map((r) => r.displayName)).toEqual([
        '小小',
        '张三',
        'u0007',
        '13800000000',
        '成员',
      ]);
    });
  });
});
