import { Entity, PrimaryColumn, Column, ManyToOne } from 'typeorm';
import { Family } from './family.entity';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';
export enum MemberStatus {
  PENDING = 0, // 待审核
  APPROVED = 1, // 已加入
  REJECTED = 2, // 已拒绝
  LEFT = 3, // 已退出
  INVITE = 4, // 邀请用户加入等待用户同意
  DISABLED = 5,
  QUIT, // 黑名单 不能再申请加入该家庭
}

@Entity('family_member')
export class FamilyMember {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column()
  familyId: string;

  @ManyToOne(() => Family, (family) => family.members)
  family: Family;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.id)
  user: UserInfo;

  @Column({ type: 'int', default: MemberStatus.PENDING })
  status: MemberStatus;

  @Column({ default: 'member' })
  role: 'member' | 'admin' | 'owner';

  @Column({ default: 'Y', length: 10 })
  enabled: 'Y' | 'N';

  @Column({ nullable: true })
  desc: string; // 拒绝原因， 审核通过的原因等

  @Column({
    name: 'applied_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  appliedTime: number;

  @Column({
    name: 'approved_time',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  approvedTime: number;

  @Column({
    name: 'rejected_time',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  rejectedTime: number;
}
