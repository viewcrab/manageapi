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
import { ForbiddenException, NotFoundException } from '@nestjs/common';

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

      await expect(service.create(dto)).rejects.toThrow();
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
});
