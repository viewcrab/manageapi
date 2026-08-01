import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 应用基础信息表 app
 * 应用类型 appType 引用快码 APP_TYPE 组的 value（app/h5/mini_program）
 * 图标 iconFileId 引用 file_record.id，文件由文件管理模块负责上传/存储/流式访问
 */
@Entity('app')
export class App {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'app_name', length: 100 })
  appName: string;

  @Column({ name: 'app_code', length: 100, unique: true })
  appCode: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'app_type', length: 50 })
  appType: string;

  /** 图标文件 id（引用 file_record.id），可为空 */
  @Column({ name: 'icon_file_id', length: 16, nullable: true })
  iconFileId?: string;

  @Column({ length: 1, default: 'Y' })
  enabled?: 'Y' | 'N';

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
}
