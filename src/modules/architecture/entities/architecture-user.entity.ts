import { Entity, PrimaryColumn, Column, ManyToOne } from 'typeorm';
import { Architecture } from './architecture.entity';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';

@Entity('architecture_user')
export class ArchitectureUser {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column()
  architectureId: string;

  @ManyToOne(() => Architecture, (architecture) => architecture.members)
  architecture: Architecture;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.id)
  user: User;

  @Column({ default: 'member' })
  role: 'owner' | 'admin' | 'member';

  @Column({ default: 'Y', length: 10 })
  enabled: 'Y' | 'N';

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;
}
