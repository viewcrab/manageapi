import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { User } from '@app/entities/user.entity';
import { FamilyMember } from './family.member.entity';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';

@Entity('family')
export class Family {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ length: 100, name: 'family_name' })
  familyName: string;


  @Column()
  ownerId: string; // 家主 ID

  @ManyToOne(() => User, (user) => user.familiesOwned)
  owner: User;

  @Column({ nullable: true })
  avatar: string;

  @Column({ nullable: true })
  desc: string;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime?: number;

  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime?: number;

  @OneToMany(() => FamilyMember, (member) => member.family)
  members: FamilyMember[];
}
