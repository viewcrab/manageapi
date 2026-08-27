import { Entity, PrimaryColumn, Column } from 'typeorm';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

/**
 * 永久文件临时访问令牌表 file_access_token
 *
 * 用途：永久文件（file_record）也需要对外暴露一个「2 小时有效的临时访问地址」，
 *       而不是直接把 /static/permanent/... 真实存储路径给用户。
 *
 * 流程：
 *   1. 用户点「复制临时地址」→ 后端创建一条 token 记录（expireAt = now + 2h），
 *      同时 file_record.accessCount +1，返回 /api/file/temp-stream/:tokenId
 *   2. 前端 <img>/浏览器 访问该 URL → 后端校验 token 是否过期（410 Gone）后流式返回文件
 *   3. 定时任务清理过期 token 记录（仅删记录，不删物理文件，物理文件在 permanent 区）
 *
 * 注意：本表只存令牌，不存物理文件。物理文件始终在 file_record 对应的 permanent 区。
 */
@Entity('file_access_token')
export class FileAccessToken {
  /** 令牌 id（nanoid 16 位），作为临时 URL 的标识 */
  @PrimaryColumn()
  id: string = nanoid(16);

  /** 关联的永久文件 id（file_record.id） */
  @Column({ name: 'file_id', length: 16 })
  fileId: string;

  /** 地址类型：
   * perm-anon 免登录永久 / perm-auth 登录永久
   * temp-auth 1 小时登录 / temp-anon 1 小时免登
   * NULL = 旧版 2 小时免登临时地址（历史数据）
   */
  @Column({
    name: 'type',
    type: 'char',
    length: 12,
    nullable: true,
    default: null,
  })
  type: string | null;

  /** 过期时间（秒级时间戳）：0=永久（无时限）；临时地址 now + 3600 */
  @Column({ name: 'expire_at', type: 'int', unsigned: true })
  expireAt: number;

  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;
}
