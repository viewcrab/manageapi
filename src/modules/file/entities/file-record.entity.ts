import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 永久文件表 file_record
 * 临时文件确认入库后的记录。
 * 文件物理存储在 uploads/permanent/{date}/{nanoid}.ext
 * 每次调用「生成访问地址」接口 accessCount +1，updateTime 刷新为当前秒级时间戳。
 */
@Entity('file_record')
export class FileRecord {
  /** 永久文件 id（nanoid 16 位） */
  @PrimaryColumn()
  id: string = nanoid(16);

  /** 原文件名 */
  @Column({ name: 'original_name', length: 255 })
  originalName: string;

  /** 存储文件名（nanoid.ext） */
  @Column({ name: 'storage_name', length: 255 })
  storageName: string;

  /** 永久区相对路径，如 permanent/20260801/xxx.png */
  @Column({ name: 'storage_path', length: 500 })
  storagePath: string;

  /** MIME 类型 */
  @Column({ name: 'mime_type', length: 100 })
  mimeType: string;

  /** 上传者 user.id（历史数据为 NULL；「我的文件」列表按此过滤） */
  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId: string | null;

  /** 文件大小（字节） */
  @Column({ type: 'int', unsigned: true })
  size: number;

  /** 访问次数（默认 0，每次生成访问地址 +1） */
  @Column({ name: 'access_count', type: 'int', unsigned: true, default: 0 })
  accessCount: number;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  /** 最后访问时间（每次生成访问地址刷新） */
  @Column({
    name: 'update_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  updateTime: number;
}
