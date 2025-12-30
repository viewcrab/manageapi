import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_info')
export class UserInfo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_code', type: 'char', length: 50, unique: true })
  userCode: string;

  @Column({ name: 'user_phone', type: 'char', length: 16, nullable: true })
  userPhone: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ name: 'user_id', unique: true })
  userId: string; // 外键，手动维护或通过关系

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
