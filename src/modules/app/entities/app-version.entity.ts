import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 应用版本记录表 app_version
 * 每次发布新增一条记录，支持多版本历史
 * packageFileId 引用 file_record.id（app/小程序的包文件）
 * accessUrl 用于 h5 等无需包文件的访问地址
 * 二者至少填一个（service 层校验）
 */
@Entity('app_version')
@Index(['appId'])
export class AppVersion {
  @PrimaryColumn()
  id: string = nanoid(16);

  @Column({ name: 'app_id', length: 16 })
  appId: string;

  @Column({ length: 50 })
  version: string;

  @Column({ name: 'update_content', type: 'text', nullable: true })
  updateContent?: string;

  /** 包文件 id（引用 file_record.id），可为空（h5 场景用 accessUrl） */
  @Column({ name: 'package_file_id', length: 16, nullable: true })
  packageFileId?: string;

  @Column({ name: 'access_url', length: 500, nullable: true })
  accessUrl?: string;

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
