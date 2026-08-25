// modules/user/user.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, UpdateResult } from 'typeorm';
import { User } from '@app/entities/user.entity';
import { QueryUserDto } from './user.dto';
import { getTimeInt } from '@app/utils';

/**
 * 用户仓储层：封装 User 实体的所有数据访问逻辑。
 *
 * ⚠️ 模板方法集——作为后续 Family/Billing/Blog/Resource 等模块迁移 Repository 模式的参照：
 * - 单实体查询：findById / findByIds / findByUserCode / findByMobile
 * - 登录：findByUserCodeAndPwd（pwd 为 md5 密文，单向不可逆）
 * - 列表：findList（分页 + 关键字；pwd 列 select:false，需显式 addSelect 后脱敏）
 * - 写操作：create / save / update / softDelete
 * - 存在性：existsByUserCode / existsByMobile
 *
 * Service 层只依赖本类，不再直接触碰 TypeORM Repository。
 */
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  /** 按 ID 查询（pwd 列为 select:false，默认不含 pwd） */
  findById(id: string): Promise<User | null> {
    return this.repo.findOneBy({ id });
  }

  /** 批量按 ID 查询（空数组直接返回，避免无效 SQL） */
  findByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.repo.createQueryBuilder('user').whereInIds(ids).getMany();
  }

  /** 按账号查询（enabled 可选：仅匹配有效账号时传 'Y'） */
  findByUserCode(userCode: string, enabled?: string): Promise<User | null> {
    return this.repo.findOneBy(enabled ? { userCode, enabled } : { userCode });
  }

  /** 按手机号查询（enabled 可选） */
  findByMobile(mobile: string, enabled?: string): Promise<User | null> {
    return this.repo.findOneBy(enabled ? { mobile, enabled } : { mobile });
  }

  /** 账号 + 密码查询（用于登录，pwd 传入 md5 密文） */
  findByUserCodeAndPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.repo.findOneBy({ userCode, pwd });
  }

  /** 分页列表：关键词 OR 匹配 userCode/name/nickname/mobile，支持单字段模糊过滤 */
  async findList(query: QueryUserDto) {
    const {
      userCode,
      name,
      mobile,
      keyword,
      excludeUserId,
      page = 1,
      pageSize = 10,
    } = query;

    const qb = this.repo
      .createQueryBuilder('user')
      .addSelect('user.pwd') // select:false 的 pwd 需显式选择
      .where('user.enabled = :enabled', { enabled: 'Y' });

    // 排除指定用户（传值则排除，不传则不排除）
    if (excludeUserId) {
      qb.andWhere('user.id != :excludeUserId', { excludeUserId });
    }

    // 通用关键字：OR 匹配 userCode/name/nickname/mobile 任一字段
    if (keyword) {
      qb.andWhere(
        `(user.userCode LIKE :kw OR user.name LIKE :kw OR user.nickname LIKE :kw OR user.mobile LIKE :kw)`,
        { kw: `%${keyword}%` },
      );
    }

    // 按用户账号模糊搜索
    if (userCode) {
      qb.andWhere('user.userCode LIKE :userCode', {
        userCode: `%${userCode}%`,
      });
    }

    // 按姓名模糊搜索
    if (name) {
      qb.andWhere('user.name LIKE :name', { name: `%${name}%` });
    }

    // 按手机号模糊搜索
    if (mobile) {
      qb.andWhere('user.mobile LIKE :mobile', { mobile: `%${mobile}%` });
    }

    const [items, total] = await qb
      .orderBy('user.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // pwd 已改为 MD5 密文存储（单向不可逆），不再下发，置空即可
    const list = items.map((user) => ({ ...user, pwd: '' }));

    return { list, total, page, pageSize };
  }

  /** 构造一个未持久化的 User 实例 */
  create(entityLike: DeepPartial<User>): User {
    return this.repo.create(entityLike);
  }

  /** 保存（新增或全量更新） */
  save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  /** 局部更新（未赋值字段不写入） */
  update(id: string, partial: DeepPartial<User>): Promise<UpdateResult> {
    return this.repo.update(id, partial);
  }

  /** 软删除：enabled = 'N' */
  async softDelete(id: string): Promise<void> {
    await this.repo.update(id, {
      enabled: 'N',
      updateTime: getTimeInt(),
    });
  }

  /** 账号是否已存在 */
  async existsByUserCode(userCode: string, enabled?: string): Promise<boolean> {
    return (await this.findByUserCode(userCode, enabled)) !== null;
  }

  /** 手机号是否已存在 */
  async existsByMobile(mobile: string, enabled?: string): Promise<boolean> {
    return (await this.findByMobile(mobile, enabled)) !== null;
  }
}
