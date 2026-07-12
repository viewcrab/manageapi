import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { nanoid } from 'nanoid';
import { Family } from '@app/modules/family/entities/family.entity';
import { FamilyMember } from '@app/modules/family/entities/family.member.entity';
import { Billing } from '@app/modules/billing/billing.entity';
import { getTimeInt } from '@app/utils';
@Entity('user') // 指定数据库表名为 'user'
export class User {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'user_code', type: 'char', length: 50, unique: true })
  userCode: string; // TypeScript 属性名（驼峰），映射到数据库字段 user_id

  @Column({ type: 'char', length: 16 })
  mobile: string;

  @Column({ name: 'pwd', select: false }) // 查询时不返回密码
  pwd: string;

  @Column({ name: 'enabled', select: true }) // 是否可用
  enabled: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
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

  // mht 刷新token
  @Column({ name: 'app_refresh_token', type: 'varchar', length: 1024, unique: false, nullable: true })
  appRefreshToken: string;
}
