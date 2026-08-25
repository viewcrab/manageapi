// modules/family/family-member.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FamilyMemberRepository } from './family-member.repository';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';

function createMockQB() {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };
}

describe('FamilyMemberRepository', () => {
  let repository: FamilyMemberRepository;
  let repo: any;
  let qb: any;

  const member: FamilyMember = {
    id: 'member_1',
    familyId: 'fam_1',
    userId: 'user_1',
    role: 'owner',
    status: MemberStatus.APPROVED,
    desc: null,
    appliedTime: 1234567890,
    approvedTime: null,
    user: {
      id: 'user_1',
      name: '张三',
      nickname: null,
      avatar: null,
      mobile: '138',
      userCode: 'zhangsan',
    } as any,
  } as unknown as FamilyMember;

  beforeEach(async () => {
    repo = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    qb = createMockQB();
    repo.createQueryBuilder.mockReturnValue(qb);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FamilyMemberRepository,
        { provide: getRepositoryToken(FamilyMember), useValue: repo },
      ],
    }).compile();

    repository = module.get<FamilyMemberRepository>(FamilyMemberRepository);
  });

  it('应该被定义', () => {
    expect(repository).toBeDefined();
  });

  describe('findById', () => {
    it('按 id 查询，relations 默认为空', async () => {
      repo.findOne.mockResolvedValue(member);
      const result = await repository.findById('member_1');
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 'member_1' },
        relations: [],
      });
      expect(result).toBe(member);
    });

    it('支持按需加载关联', async () => {
      repo.findOne.mockResolvedValue(member);
      await repository.findById('member_1', ['family']);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 'member_1' },
        relations: ['family'],
      });
    });
  });

  describe('findByUserAndFamily / findByFamilyAndUser', () => {
    it('按用户+家庭查询', async () => {
      repo.findOneBy.mockResolvedValue(member);
      await repository.findByUserAndFamily('user_1', 'fam_1');
      expect(repo.findOneBy).toHaveBeenCalledWith({
        userId: 'user_1',
        familyId: 'fam_1',
      });
    });

    it('按家庭+用户+状态查询（权限校验用）', async () => {
      repo.findOneBy.mockResolvedValue(member);
      await repository.findByFamilyAndUser(
        'fam_1',
        'user_1',
        MemberStatus.APPROVED,
      );
      expect(repo.findOneBy).toHaveBeenCalledWith({
        familyId: 'fam_1',
        userId: 'user_1',
        status: MemberStatus.APPROVED,
      });
    });
  });

  describe('findByFamilyAndUsers（批量，避免 N+1）', () => {
    it('空用户数组直接返回 []，不触发 SQL', async () => {
      const result = await repository.findByFamilyAndUsers('fam_1', []);
      expect(result).toEqual([]);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('批量 IN 查询家庭成员关系', async () => {
      qb.getMany.mockResolvedValue([member]);
      const result = await repository.findByFamilyAndUsers('fam_1', [
        'user_1',
        'user_2',
      ]);
      expect(qb.where).toHaveBeenCalledWith('member.familyId = :familyId', {
        familyId: 'fam_1',
      });
      expect(qb.andWhere).toHaveBeenCalledWith(
        'member.userId IN (:...userIds)',
        { userIds: ['user_1', 'user_2'] },
      );
      expect(result).toEqual([member]);
    });
  });

  describe('getMembers', () => {
    it('不带状态过滤返回全部成员并映射字段', async () => {
      qb.getMany.mockResolvedValue([member]);
      const result = await repository.getMembers('fam_1');
      expect(qb.andWhere).not.toHaveBeenCalled();
      expect(result[0].name).toBe('张三');
      expect(result[0]).not.toHaveProperty('user');
    });

    it('带状态过滤时追加 andWhere', async () => {
      qb.getMany.mockResolvedValue([member]);
      await repository.getMembers('fam_1', MemberStatus.APPROVED);
      expect(qb.andWhere).toHaveBeenCalledWith('member.status = :status', {
        status: MemberStatus.APPROVED,
      });
    });
  });

  describe('写操作', () => {
    it('create/save 透传', () => {
      repo.create.mockReturnValue(member);
      repo.save.mockResolvedValue(member);
      expect(repository.create({ id: 'x' } as any)).toBe(member);
      expect(repository.save(member)).resolves.toBe(member);
    });
  });
});
