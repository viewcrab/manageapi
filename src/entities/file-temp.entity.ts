import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 临时文件表 file_temp
 * 上传后未确认入库的文件记录。
 * 文件物理存储在 uploads/temp/{date}/{nanoid}.ext
 * 过期时间 expireAt = createTime + 7200（2 小时），过期后由定时任务清理。
 */
@Entity('file_temp')
export class FileTemp {
  /** 临时数据库 id（nanoid 16 位） */
  @PrimaryColumn()
  id: string = nanoid(16);

  /** 原文件名 */
  @Column({ name: 'original_name', length: 255 })
  originalName: string;

  /** 存储文件名（nanoid.ext） */
  @Column({ name: 'storage_name', length: 255 })
  storageName: string;

  /** 临时区相对路径，如 temp/20260801/xxx.png */
  @Column({ name: 'storage_path', length: 500 })
  storagePath: string;

  /** MIME 类型 */
  @Column({ name: 'mime_type', length: 100 })
  mimeType: string;

  /** 文件大小（字节） */
  @Column({ type: 'int', unsigned: true })
  size: number;

  /** 访问次数（默认 0，每次被实际访问 +1） */
  @Column({ name: 'access_count', type: 'int', unsigned: true, default: 0 })
  accessCount: number;

  /** 上传意图标识：'Y' 想要永久 / 'N' 仅临时。仅作记录，不影响手动转永久 */
  @Column({ name: 'permanent_intent', type: 'char', length: 1 })
  permanentIntent: string;

  /** 上传者 user.id（历史数据为 NULL，转永久时带到 file_record） */
  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId: string | null;

  /** 过期时间戳（秒）：createTime + 7200 */
  @Column({ name: 'expire_at', type: 'int', unsigned: true })
  expireAt: number;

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
