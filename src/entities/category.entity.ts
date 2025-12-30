import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('category')
export class Category {
  @PrimaryGeneratedColumn() // 默认是 int，自增
  id: number;

  @Column({ type: 'int', nullable: true })
  pid: number | null; // 父级 ID，根节点为 null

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

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
};