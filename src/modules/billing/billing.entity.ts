import { getTimeInt } from '@app/utils';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@app/entities/user.entity';
import { BillingCategory } from './entities/billing-category.entity';

export type EnabledStatus = 'Y' | 'N';

@Entity('billing')
export class Billing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to(entityValue: string): number {
        // 保存到数据库时：number → string
        return Number(entityValue);
      },
      from(databaseValue: string): number {
        // 从数据库读取时：string → number
        return Number(databaseValue);
      },
    },
  })
  value: number; // 花费金额

  @Column({ length: 50 })
  platform?: string; // 平台：京东、超市等

  // ⚠️ 旧字段：存的是 quick_code BILLING_TYPE 的 value。已被 billingCategoryId 取代，
  // 仅为存量数据迁移过渡与回滚兜底保留，新数据不再写入。
  @Column({ length: 50 })
  billingType?: string; // 账单分类（旧）：教育、医疗等（对应 quick_code BILLING_TYPE）

  /** 账单分类 billing_category.id（新）。关系存在只为让列表一次 JOIN 出分类名 */
  @Column({
    name: 'billing_category_id',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  billingCategoryId?: string | null;

  @ManyToOne(() => BillingCategory, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'billing_category_id', referencedColumnName: 'id' })
  billingCategory?: BillingCategory;

  @Column({ length: 50 })
  type: string; // 收支类型：OUTPUT=支出（花出去的钱），INPUT=收入（收到的钱）

  @Column({ nullable: true, length: 255 })
  address?: string; // 花费地址

  @Column({ nullable: true, type: 'double' }) // MySQL 用 double，PostgreSQL 用 float8
  lng?: number; // 经度

  @Column({ nullable: true, type: 'double' })
  lat?: number; // 纬度

  @Column({ name: 'user_id' })
  userId: string; // 所属用户 ID（假设是 UUID）

  @ManyToOne(() => User, (user) => user.billings, {
    createForeignKeyConstraints: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: User;

  @Column({
    name: 'billing_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  billingTime: number; // 账单发生时间

  @Column({ nullable: true, length: 500, name: 'billing_desc' })
  billingDesc?: string; // 账单说明

  @Column({ nullable: true, length: 50 })
  member?: string; // 记账成员：本人、老婆、孩子等（前端成员标签）

  @Column({ default: 'Y' })
  enabled: EnabledStatus; // 'Y' = 正常, 'N' = 软删除

  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime: number;
}
