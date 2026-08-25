// modules/user/user.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserRepository } from './user.repository';
import { User } from '@app/entities/user.entity';

function createMockQB() {
  return {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    whereInIds: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getManyAndCount: jest.fn(),
  };
}

describe('UserRepository', () => {
  let repository: UserRepository;
  let repo: any;
  let qb: any;

  const user: User = {
    id: 'user_1',
    userCode: 'zhangsan',
    name: '张三',
    nickname: null,
    mobile: '13800138000',
    enabled: 'Y',
    avatar: null,
    pwd: '',
    appRefreshToken: null,
    createTime: 1234567890,
    updateTime: 1234567890,
  } as unknown as User;

  beforeEach(async () => {
    repo = {
      findOneBy: jest.fn(),
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };
    qb = createMockQB();
    repo.createQueryBuilder.mockReturnValue(qb);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserRepository,
        { provide: getRepositoryToken(User), useValue: repo },
      ],
    }).compile();

    repository = module.get<UserRepository>(UserRepository);
  });

  it('应该被定义', () => {
    expect(repository).toBeDefined();
  });

  describe('findById', () => {
    it('按 id 查询', async () => {
      repo.findOneBy.mockResolvedValue(user);
      const result = await repository.findById('user_1');
      expect(repo.findOneBy).toHaveBeenCalledWith({ id: 'user_1' });
      expect(result).toBe(user);
    });
  });

  describe('findByIds', () => {
    it('空数组直接返回 []，不触发 SQL', async () => {
      const result = await repository.findByIds([]);
      expect(result).toEqual([]);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('非空数组走 whereInIds', async () => {
      qb.getMany.mockResolvedValue([user]);
      const result = await repository.findByIds(['user_1']);
      expect(qb.whereInIds).toHaveBeenCalledWith(['user_1']);
      expect(result).toEqual([user]);
    });
  });

  describe('findByUserCode / findByMobile', () => {
    it('enabled 参数可选', async () => {
      repo.findOneBy.mockResolvedValue(user);
      await repository.findByUserCode('zhangsan', 'Y');
      expect(repo.findOneBy).toHaveBeenCalledWith({
        userCode: 'zhangsan',
        enabled: 'Y',
      });

      repo.findOneBy.mockClear();
      await repository.findByUserCode('zhangsan');
      expect(repo.findOneBy).toHaveBeenCalledWith({ userCode: 'zhangsan' });
    });

    it('findByUserCodeAndPwd 传 userCode + pwd 密文', async () => {
      repo.findOneBy.mockResolvedValue(user);
      const result = await repository.findByUserCodeAndPwd(
        'zhangsan',
        'hash-pwd',
      );
      expect(repo.findOneBy).toHaveBeenCalledWith({
        userCode: 'zhangsan',
        pwd: 'hash-pwd',
      });
      expect(result).toBe(user);
    });
  });

  describe('findList', () => {
    it('默认查询仅 enabled=Y，含分页与排序', async () => {
      qb.getManyAndCount.mockResolvedValue([[user], 1]);
      const result = await repository.findList({ page: 2, pageSize: 5 });

      expect(qb.where).toHaveBeenCalledWith('user.enabled = :enabled', {
        enabled: 'Y',
      });
      expect(qb.orderBy).toHaveBeenCalledWith('user.createTime', 'DESC');
      expect(qb.skip).toHaveBeenCalledWith(5);
      expect(qb.take).toHaveBeenCalledWith(5);
      expect(result).toEqual({ list: [user], total: 1, page: 2, pageSize: 5 });
    });

    it('keyword 触发 OR 模糊条件', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.findList({ keyword: 'san' });
      expect(qb.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('userCode LIKE :kw'),
        { kw: '%san%' },
      );
    });

    it('excludeUserId 触发排除条件', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.findList({ excludeUserId: 'user_9' });
      expect(qb.andWhere).toHaveBeenCalledWith('user.id != :excludeUserId', {
        excludeUserId: 'user_9',
      });
    });
  });

  describe('写操作', () => {
    it('create/save 透传 repo', async () => {
      repo.create.mockReturnValue(user);
      repo.save.mockResolvedValue(user);
      expect(repository.create({ id: 'user_1' } as any)).toBe(user);
      await expect(repository.save(user)).resolves.toBe(user);
    });

    it('softDelete 更新 enabled=N', async () => {
      repo.update.mockResolvedValue({ affected: 1 });
      await repository.softDelete('user_1');
      expect(repo.update).toHaveBeenCalledWith(
        'user_1',
        expect.objectContaining({
          enabled: 'N',
          updateTime: expect.any(Number),
        }),
      );
    });

    it('update 透传 repo.update', async () => {
      await repository.update('user_1', { mobile: '139' });
      expect(repo.update).toHaveBeenCalledWith('user_1', { mobile: '139' });
    });
  });

  describe('existsBy*', () => {
    it('存在返回 true，不存在返回 false', async () => {
      repo.findOneBy.mockResolvedValueOnce(user);
      expect(await repository.existsByUserCode('zhangsan')).toBe(true);

      repo.findOneBy.mockResolvedValueOnce(null);
      expect(await repository.existsByUserCode('nobody')).toBe(false);

      repo.findOneBy.mockResolvedValueOnce(null);
      expect(await repository.existsByMobile('139')).toBe(false);
    });
  });
});
