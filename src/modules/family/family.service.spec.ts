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
    };

    mockFamilyMemberRepository = {
      findById: jest.fn(),
      findByUserAndFamily: jest.fn(),
      findByFamilyAndUsers: jest.fn(),
      findByFamilyAndUser: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      getMembers: jest.fn(),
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
});
