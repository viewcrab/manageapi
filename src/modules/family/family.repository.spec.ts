// modules/family/family.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Brackets } from 'typeorm';
import { FamilyRepository } from './family.repository';
import { Family } from './entities/family.entity';
import { MemberStatus } from './entities/family.member.entity';

function createMockQB() {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
    getRawMany: jest.fn(),
  };
}

describe('FamilyRepository', () => {
  let repository: FamilyRepository;
  let repo: any;
  let dataSource: any;
  let qb: any;
  let memberQB: any;

  const family: Family = {
    id: 'fam_1',
    familyName: '测试家庭',
    desc: '',
    avatar: '',
    ownerId: 'user_1',
    owner: {
      id: 'user_1',
      name: '张三',
      nickname: null,
      userCode: 'zhangsan',
      avatar: null,
    } as any,
    createTime: 1234567890,
    updateTime: 1234567890,
  } as Family;

  beforeEach(async () => {
    repo = {
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    qb = createMockQB();
    memberQB = createMockQB();
    repo.createQueryBuilder.mockReturnValue(qb);

    dataSource = {
      transaction: jest.fn(),
      getRepository: jest.fn().mockReturnValue({
        createQueryBuilder: jest.fn().mockReturnValue(memberQB),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FamilyRepository,
        { provide: getRepositoryToken(Family), useValue: repo },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    repository = module.get<FamilyRepository>(FamilyRepository);
  });

  it('应该被定义', () => {
    expect(repository).toBeDefined();
  });

  describe('单实体查询', () => {
    it('findById 按 id 查询', async () => {
      repo.findOneBy.mockResolvedValue(family);
      const result = await repository.findById('fam_1');
      expect(repo.findOneBy).toHaveBeenCalledWith({ id: 'fam_1' });
      expect(result).toBe(family);
    });

    it('findByName 查重', async () => {
      repo.findOne.mockResolvedValue(family);
      const result = await repository.findByName('测试家庭');
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { familyName: '测试家庭' },
      });
      expect(result).toBe(family);
    });
  });

  describe('createWithOwner', () => {
    it('同一事务内创建家庭 + 家主成员', async () => {
      const savedFamily = { ...family };
      const manager = {
        create: jest.fn().mockReturnValueOnce({ ...family }),
        save: jest
          .fn()
          .mockResolvedValueOnce(savedFamily)
          .mockResolvedValueOnce({ id: 'member_1' }),
      };
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof manager) => Promise<unknown>) => cb(manager),
      );

      const result = await repository.createWithOwner({
        familyName: '测试家庭',
        ownerId: 'user_1',
      });

      expect(dataSource.transaction).toHaveBeenCalled();
      expect(manager.create).toHaveBeenCalledTimes(2);
      expect(manager.save).toHaveBeenCalledTimes(2);
      expect(result).toBe(savedFamily);
    });
  });

  describe('findAllWithOwner', () => {
    it('无家庭时直接返回空列表，不触发成员数统计', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      const result = await repository.findAllWithOwner(1, 10);

      expect(result).toEqual({ list: [], total: 0, page: 1, pageSize: 10 });
      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith(
        'family.owner',
        'owner',
      );
      expect(dataSource.getRepository).not.toHaveBeenCalled();
    });

    it('有家庭时附加成员数', async () => {
      qb.getManyAndCount.mockResolvedValue([[family], 1]);
      memberQB.getRawMany.mockResolvedValue([
        { familyId: 'fam_1', count: '3' },
      ]);

      const result = await repository.findAllWithOwner(1, 10);

      expect(memberQB.andWhere).toHaveBeenCalledWith(
        'member.status = :status',
        { status: MemberStatus.APPROVED },
      );
      expect(result.list[0].memberCount).toBe(3);
      expect(result.total).toBe(1);
    });

    it('keyword 触发 Brackets 模糊条件', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.findAllWithOwner(1, 10, '测试');

      expect(qb.andWhere).toHaveBeenCalledWith(expect.any(Brackets));
    });
  });
});
