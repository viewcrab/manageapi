import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('user') // 指定数据库表名为 'user'
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_code', type: 'char', length: 50, unique: true })
  userCode: string; // TypeScript 属性名（驼峰），映射到数据库字段 user_id

  @Column({ type: 'char', length: 16 })
  mobile: string;

  @Column({ name: 'pwd', select: true }) // 查询时不返回密码
  pwd: string;

  @Column({ name: 'enabled', select: true }) // 是否可用
  enabled: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
}
