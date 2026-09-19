// modules/billing/billing-category.service.spec.ts
jest.mock('nanoid', () => ({
  nanoid: jest.fn(() => 'mock_nanoid_16'),
}));

import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BillingCategoryService } from './billing-category.service';
import { BillingCategoryRepository } from './billing-category.repository';
import { BillingCategory } from './entities/billing-category.entity';

/** 构造分类行（path 默认由 id 推导，与 service 的根节点规则一致） */
function cat(partial: Partial<BillingCategory>): BillingCategory {
  const id = partial.id ?? 'cat_1';
  return {
    id,
    userId: null,
    parentId: null,
    name: '餐饮',
    path: `/${id}`,
    icon: null,
    sort: 0,
    enabled: 'Y',
    createTime: 1,
    updateTime: 1,
    ...partial,
  } as BillingCategory;
}

describe('BillingCategoryService', () => {
  let service: BillingCategoryService;
  let repo: any;

  beforeEach(async () => {
    repo = {
      findById: jest.fn(),
      findByNameAndOwner: jest.fn(),
      findByParentId: jest.fn().mockResolvedValue([]),
      findByPathPrefix: jest.fn().mockResolvedValue([]),
      findByIds: jest.fn().mockResolvedValue([]),
      // 模拟 TypeORM repo.create：套用实体默认值（含 id = nanoid(16)）
      create: jest.fn((v: any) => Object.assign(new BillingCategory(), v)),
      save: jest.fn((v: any) => Promise.resolve(v)),
      countByPid: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue(undefined),
      findSystemEnabled: jest.fn().mockResolvedValue([]),
      findUserEnabled: jest.fn().mockResolvedValue([]),
      findAdminList: jest.fn().mockResolvedValue([]),
      countBillsByCategoryIds: jest.fn().mockResolvedValue(new Map()),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingCategoryService,
        { provide: BillingCategoryRepository, useValue: repo },
      ],
    }).compile();

    service = module.get<BillingCategoryService>(BillingCategoryService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('findTreeForUser', () => {
    it('公共 ∪ 我的，并组装成两级树', async () => {
      repo.findSystemEnabled.mockResolvedValue([
        cat({ id: 'sys_1', userId: null, name: '餐饮' }),
        cat({ id: 'sys_2', userId: null, name: '交通' }),
      ]);
      repo.findUserEnabled.mockResolvedValue([
        cat({
          id: 'u_1',
          userId: 'user_1',
          parentId: 'sys_1',
          name: '早餐',
          path: '/sys_1/u_1',
        }),
      ]);

      const tree = await service.findTreeForUser('user_1');

      const food = tree.find((n) => n.id === 'sys_1');
      expect(food?.children?.map((c) => c.name)).toEqual(['早餐']);
      expect(food?.source).toBe('system');
      // 没有子节点的节点不带 children 字段
      expect(tree.find((n) => n.id === 'sys_2')?.children).toBeUndefined();
    });

    it('没有用户ID时抛异常', async () => {
      await expect(service.findTreeForUser('')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('createForUser', () => {
    it('创建私有分类，userId 为调用者', async () => {
      repo.findByNameAndOwner.mockResolvedValue(null);
      repo.save.mockImplementation((v: any) => Promise.resolve(v));

      const result = await service.createForUser({ name: '奶茶' }, 'user_1');

      expect(repo.findByNameAndOwner).toHaveBeenCalledWith('奶茶', 'user_1');
      expect(result.source).toBe('user');
      expect(result.userId).toBe('user_1');
      // 顶级分类 path = /<id>
      expect(result.path).toBe(`/${result.id}`);
    });

    it('同名分类已存在时抛异常', async () => {
      repo.findByNameAndOwner.mockResolvedValue(
        cat({ id: 'dup', userId: 'user_1' }),
      );

      await expect(
        service.createForUser({ name: '餐饮' }, 'user_1'),
      ).rejects.toThrow('已存在同名分类');
    });

    it('名称前后空格被裁剪，纯空格视为空', async () => {
      await expect(
        service.createForUser({ name: '   ' }, 'user_1'),
      ).rejects.toThrow('分类名称不能为空');
    });

    it('建第三级时抛异常（最多两级）', async () => {
      // 父级已经是第二级（path 两段）
      repo.findById.mockResolvedValue(
        cat({ id: 'lv2', userId: null, parentId: 'lv1', path: '/lv1/lv2' }),
      );
      repo.findByNameAndOwner.mockResolvedValue(null);

      await expect(
        service.createForUser({ name: '面食', parentId: 'lv2' }, 'user_1'),
      ).rejects.toThrow('最多支持两级分类');
    });

    it('不允许把子分类挂在别人的私有分类下', async () => {
      repo.findById.mockResolvedValue(
        cat({ id: 'other', userId: 'user_2', name: '别人的' }),
      );
      repo.findByNameAndOwner.mockResolvedValue(null);

      await expect(
        service.createForUser({ name: '子项', parentId: 'other' }, 'user_1'),
      ).rejects.toThrow('父级分类不存在');
    });

    it('允许把子分类挂在公共分类下', async () => {
      repo.findById.mockResolvedValue(
        cat({ id: 'sys_1', userId: null, name: '餐饮' }),
      );
      repo.findByNameAndOwner.mockResolvedValue(null);

      const result = await service.createForUser(
        { name: '早餐', parentId: 'sys_1' },
        'user_1',
      );

      expect(result.parentId).toBe('sys_1');
      expect(result.path).toBe('/sys_1/mock_nanoid_16');
    });
  });

  describe('updateForUser', () => {
    it('公共分类不可修改', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'sys_1', userId: null }));

      await expect(
        service.updateForUser({ id: 'sys_1', name: '新名' }, 'user_1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('不能改他人的私有分类', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_2', userId: 'user_2' }));

      await expect(
        service.updateForUser({ id: 'u_2', name: '新名' }, 'user_1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('只传 parentId 不传 name 时保留原名（移动层级不改名）', async () => {
      repo.findById.mockResolvedValue(
        cat({ id: 'u_1', userId: 'user_1', name: '奶茶' }),
      );

      const result = await service.updateForUser(
        { id: 'u_1', parentId: null } as any,
        'user_1',
      );

      expect(result.name).toBe('奶茶');
      expect(repo.findByNameAndOwner).not.toHaveBeenCalled();
    });

    it('传了空名称要报错，而不是静默保留原名', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));

      await expect(
        service.updateForUser({ id: 'u_1', name: '   ' }, 'user_1'),
      ).rejects.toThrow('分类名称不能为空');
    });

    it('改名时检查同名冲突', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));
      repo.findByNameAndOwner.mockResolvedValue(
        cat({ id: 'u_9', userId: 'user_1', name: '交通' }),
      );

      await expect(
        service.updateForUser({ id: 'u_1', name: '交通' }, 'user_1'),
      ).rejects.toThrow('已存在同名分类');
    });

    it('不能把父级设成自己的后代（防环）', async () => {
      repo.findById.mockImplementation((id: string) =>
        Promise.resolve(
          id === 'u_1'
            ? cat({ id: 'u_1', userId: 'user_1', path: '/u_1' })
            : cat({
                id: 'u_2',
                userId: 'user_1',
                parentId: 'u_1',
                path: '/u_1/u_2',
              }),
        ),
      );

      await expect(
        service.updateForUser({ id: 'u_1', parentId: 'u_2' }, 'user_1'),
      ).rejects.toThrow('父分类不能是自己的子分类');
    });
  });

  describe('removeForUser', () => {
    it('有子分类时拒绝删除', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));
      repo.countByPid.mockResolvedValue(2);

      await expect(service.removeForUser('u_1', 'user_1')).rejects.toThrow(
        '存在子分类，无法删除',
      );
    });

    it('软删除而非物理删除（历史账单要能继续解析出分类名）', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));

      await service.removeForUser('u_1', 'user_1');

      expect(repo.update).toHaveBeenCalledWith(
        'u_1',
        expect.objectContaining({ enabled: 'N' }),
      );
    });
  });

  describe('assertUsable', () => {
    it('公共分类对任何用户可用', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'sys_1', userId: null }));
      await expect(
        service.assertUsable('sys_1', 'user_1'),
      ).resolves.toBeDefined();
    });

    it('自己的私有分类可用', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));
      await expect(
        service.assertUsable('u_1', 'user_1'),
      ).resolves.toBeDefined();
    });

    it('别人的私有分类不可用', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_2', userId: 'user_2' }));
      await expect(service.assertUsable('u_2', 'user_1')).rejects.toThrow(
        '分类不存在或无权使用',
      );
    });

    it('已软删的分类不可用', async () => {
      repo.findById.mockResolvedValue(
        cat({ id: 'u_1', userId: 'user_1', enabled: 'N' }),
      );
      await expect(service.assertUsable('u_1', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('不存在的分类抛异常', async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.assertUsable('nope', 'user_1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('expandSubtreeIds', () => {
    it('把父分类展开成父 + 全部后代', async () => {
      repo.findByIds.mockResolvedValue([cat({ id: 'sys_1', path: '/sys_1' })]);
      repo.findByPathPrefix.mockResolvedValue([
        cat({ id: 'u_1', parentId: 'sys_1', path: '/sys_1/u_1' }),
      ]);

      const ids = await service.expandSubtreeIds(['sys_1']);

      expect(ids.sort()).toEqual(['sys_1', 'u_1']);
      expect(repo.findByPathPrefix).toHaveBeenCalledWith('/sys_1');
    });

    it('空数组不查库', async () => {
      await expect(service.expandSubtreeIds([])).resolves.toEqual([]);
      expect(repo.findByIds).not.toHaveBeenCalled();
    });
  });

  describe('findAdminList', () => {
    it('带归属、创建人、账单数', async () => {
      repo.findAdminList.mockResolvedValue([
        cat({ id: 'sys_1', userId: null, name: '餐饮' }),
        cat({
          id: 'u_1',
          userId: 'user_1',
          name: '奶茶',
          user: { id: 'user_1', name: '张三' } as any,
        }),
      ]);
      repo.countBillsByCategoryIds.mockResolvedValue(
        new Map([
          ['sys_1', 12],
          ['u_1', 0],
        ]),
      );

      const list = await service.findAdminList({});

      expect(list[0]).toMatchObject({
        id: 'sys_1',
        source: 'system',
        billingCount: 12,
      });
      expect(list[0].userName).toBeUndefined();
      expect(list[1]).toMatchObject({
        id: 'u_1',
        source: 'user',
        userName: '张三',
        billingCount: 0,
      });
    });
  });

  describe('后台 CRUD', () => {
    it('后台创建的是公共分类（userId 为 null）', async () => {
      repo.findByNameAndOwner.mockResolvedValue(null);

      const result = await service.createForAdmin({ name: '餐饮' });

      expect(repo.findByNameAndOwner).toHaveBeenCalledWith('餐饮', null);
      expect(result.source).toBe('system');
      expect(result.userId).toBeNull();
    });

    it('公共分类的父级必须是公共分类', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_1', userId: 'user_1' }));

      await expect(
        service.createForAdmin({ name: '子项', parentId: 'u_1' }),
      ).rejects.toThrow('公共分类的父级必须是公共分类');
    });

    it('后台可改任意用户的私有分类', async () => {
      repo.findById.mockResolvedValue(cat({ id: 'u_2', userId: 'user_2' }));

      const result = await service.updateForAdmin({
        id: 'u_2',
        name: '新名',
      });

      expect(result.name).toBe('新名');
    });

    it('改不存在的分类抛 NotFound', async () => {
      repo.findById.mockResolvedValue(null);
      await expect(
        service.updateForAdmin({ id: 'nope', name: 'x' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
