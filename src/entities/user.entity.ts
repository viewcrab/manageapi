import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { nanoid } from 'nanoid';
import { Family } from '@app/modules/family/entities/family.entity';
import { FamilyMember } from '@app/modules/family/entities/family.member.entity';
import { Billing } from '@app/modules/billing/billing.entity';
import { BillingCategory } from '@app/modules/billing/entities/billing-category.entity';
import { getTimeInt } from '@app/utils';
@Entity('user') // 指定数据库表名为 'user'
export class User {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_code', type: 'char', length: 50, unique: true })
  userCode: string;

  @Column({ type: 'char', length: 16 })
  mobile: string;

  @Column({ name: 'pwd', type: 'text', select: false }) // md5('viewcrabuser'+明文) 32 位密文，改 TEXT 避免行内占用；select:false 仍生效
  pwd: string;

  @Column({ name: 'enabled', type: 'char', length: 1, default: 'Y' }) // 只存 'Y'/'N'，无需 varchar(255)
  enabled: string;

  @Column({ type: 'text', nullable: true }) // 头像 URL 可能较长，改 TEXT off-page
  avatar: string;

  @Column({ type: 'varchar', length: 100, nullable: true }) // 真实姓名一般不超 100 字
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true }) // 昵称一般不超 100 字
  nickname: string;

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

  @OneToMany(() => Family, (family) => family.owner)
  familiesOwned: Family[];

  // 👨‍👩‍👧 反向关系2：该用户申请/加入的家庭成员记录
  @OneToMany(() => FamilyMember, (member) => member.user)
  familyMemberships: FamilyMember[];

  // 账单记录
  @OneToMany(() => Billing, (billing) => billing.user)
  billings: Billing[];

  // 用户自建的账单分类（公共分类 user_id 为 NULL，不属于任何用户）
  @OneToMany(() => BillingCategory, (category) => category.user)
  billingCategories: BillingCategory[];

  // mht 刷新token（通常 > 512 字节，改 TEXT off-page，避免行大小超限 ER_TOO_BIG_ROWSIZE）
  // select:false —— 刷新令牌仅写入/清除，绝不随默认查询下发；需要时显式 addSelect
  @Column({
    name: 'app_refresh_token',
    type: 'text',
    nullable: true,
    select: false,
  })
  appRefreshToken: string;
}
