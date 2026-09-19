import { getTimeInt } from '@app/utils';
import { User } from '@app/entities/user.entity';
import { nanoid } from 'nanoid';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';

/** 归属类型：系统公共分类 / 用户私有分类 */
export type BillingCategorySource = 'system' | 'user';

export type BillingCategoryStatus = 'Y' | 'N';

/**
 * 账单分类（系统公共 + 用户私有，最多两级树形）。
 *
 * - `user_id IS NULL` → 系统公共分类，后台维护，所有用户可见
 * - `user_id = <uid>` → 用户私有分类，仅本人可见
 *
 * ⚠️ 唯一键 `(owner_key, name)` 依赖生成列 `owner_key`，TypeORM 无法表达，
 * 因此下面的 @Index 只是文档；真正的 DDL 由
 * `BillingRepository.ensureTables()` / `sql/billing-category-tables.sql` 负责
 * （项目 synchronize: false，装饰器不建任何东西）。
 */
@Entity('billing_category')
@Index('idx_billing_category_user', ['userId'])
@Index('idx_billing_category_parent', ['parentId'])
export class BillingCategory {
  @PrimaryColumn()
  id: string = nanoid(16);

  /** 归属 user.id（VARCHAR(255)：混存 nanoid(16) 与 UUID(36)）；NULL = 系统公共分类 */
  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId: string | null = null;

  @ManyToOne(() => User, (user) => user.billingCategories, {
    createForeignKeyConstraints: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user?: User;

  /** 父分类 id；NULL = 顶级分类 */
  @Column({ name: 'parent_id', type: 'varchar', length: 16, nullable: true })
  parentId: string | null = null;

  /** 分类名称：同一归属（user_id）下唯一 */
  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** 祖先链 /id/id，子树前缀查询用 */
  @Column({ type: 'varchar', length: 255, default: '' })
  path: string;

  /** 图标（emoji 或类名，前端可选） */
  @Column({ type: 'varchar', length: 50, nullable: true })
  icon?: string | null;

  @Column({ type: 'int', default: 0 })
  sort: number;

  /** 'Y' = 正常, 'N' = 软删除（历史账单仍要能解析出分类名） */
  @Column({ type: 'char', length: 1, default: 'Y' })
  enabled: BillingCategoryStatus;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime: number;
}
