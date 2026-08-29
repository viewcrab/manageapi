import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { User } from '@app/entities/user.entity';
import { ArchitectureUser } from './architecture-user.entity';
import { getTimeInt } from '@app/utils';
import { nanoid } from 'nanoid';

@Entity('architecture')
export class Architecture {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  parentId: string | null;

  @ManyToOne(() => Architecture, (architecture) => architecture.children, {
    nullable: true,
  })
  parent: Architecture;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ownerId: string | null;

  @ManyToOne(() => User, (user) => user.id, { nullable: true })
  owner?: User;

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

  @OneToMany(() => Architecture, (architecture) => architecture.parent)
  children: Architecture[];

  @OneToMany(() => ArchitectureUser, (member) => member.architecture)
  members: ArchitectureUser[];
}
