import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('quick_code_group')
export class QuickCodeGroup {
  @PrimaryGeneratedColumn() // 默认是 int，自增
  id: number;

  @Column({ length: 100, name: 'group_label' })
  groupLabel: string;

  @Column({ length: 100, unique: true, name: 'group_value' })
  groupValue: string;

  @Column({ nullable: true, length: 50 })
  icon?: string;

  @Column({ nullable: true, length: 255 })
  desc?: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true })
  updateTime: number;
}

@Entity('quick_code')
export class QuickCode {
  @PrimaryGeneratedColumn() // 默认是 int，自增
  id: number;

  @Column({ type: 'int', nullable: true })
  pid: number | null; // 父级 ID，根节点为 null

  @Column({ length: 100, name: 'group_code' })
  groupCode: string;

  @Column({ length: 100 })
  label: string;

  @Column({ length: 100, unique: true })
  value: string;

  @Column({ nullable: true })
  path: string; // 如 /1/3/7

  @Column({ nullable: true, length: 50 })
  icon?: string;

  @Column({ nullable: true, length: 255 })
  desc?: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true })
  updateTime: number;
}
