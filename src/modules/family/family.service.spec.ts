// modules/family/family.service.spec.ts
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'mock_nanoid_16'),
}));

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-1234'),
}));
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { FamilyService } from './family.service';
import { Family } from './entities/family.entity';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';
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
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      })),
    };

    mockFamilyMemberRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FamilyService,
        {
          provide: getRepositoryToken(Family),
          useValue: mockFamilyRepository,
        },
        {
          provide: getRepositoryToken(FamilyMember),
          useValue: mockFamilyMemberRepository,
        },
        {
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn(() => ({
              connect: jest.fn(),
              startTransaction: jest.fn(),
              commitTransaction: jest.fn(),
              rollbackTransaction: jest.fn(),
              release: jest.fn(),
              manager: {
                save: jest.fn().mockResolvedValue(mockFamily),
                create: jest.fn().mockReturnValue(mockMember),
              },
            })),
            query: jest.fn().mockResolvedValue([]),
          },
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

      mockFamilyRepository.findOne.mockResolvedValue(null);
      mockFamilyRepository.create.mockReturnValue(mockFamily);

      const result = await service.create(dto);

      expect(result).toBeDefined();
    });

    it('家庭名称已存在时应该抛出异常', async () => {
      const dto = {
        familyName: '测试家庭',
        ownerId: 'user_123',
        desc: '',
        avatar: '',
      };

      mockFamilyRepository.findOne.mockResolvedValue(mockFamily);

      await expect(service.create(dto)).rejects.toThrow();
    });
  });

  describe('applyToFamily', () => {
    it('应该申请加入家庭', async () => {
      mockFamilyRepository.findOneBy.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findOneBy.mockResolvedValue(null);
      mockFamilyMemberRepository.create.mockReturnValue(mockMember);
      mockFamilyMemberRepository.save.mockResolvedValue(mockMember);

      await expect(service.applyToFamily('user_456', 'family_123')).resolves.not.toThrow();
    });

    it('已经是家庭成员时应该抛出异常', async () => {
      mockFamilyRepository.findOneBy.mockResolvedValue(mockFamily);
      mockFamilyMemberRepository.findOneBy.mockResolvedValue({
        ...mockMember,
        status: MemberStatus.APPROVED,
      });

      await expect(service.applyToFamily('user_456', 'family_123')).rejects.toThrow();
    });

    it('家庭不存在时应该抛出异常', async () => {
      mockFamilyRepository.findOneBy.mockResolvedValue(null);

      await expect(service.applyToFamily('user_456', 'not_exist')).rejects.toThrow(
        NotFoundException,
      );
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

      const mockQB = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockMembers),
      };

      mockFamilyMemberRepository.createQueryBuilder.mockReturnValue(mockQB);

      const result = await service.getFamilyMembers('family_123');

      expect(result).toBeDefined();
      expect(result.length).toBe(2);
    });
  });
});