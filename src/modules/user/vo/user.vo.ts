// src/modules/user/vo/user.vo.ts
import { User } from '@app/entities/user.entity';

/**
 * 用户对外 VO（API 返回层）。
 *
 * 仅暴露前端消费的标量字段，字段名与 User 实体完全一致（前端契约不变）；
 * 剔除内部字段：`pwd`、`appRefreshToken`（敏感，实体已 select:false）以及关系集合。
 */
export interface UserVo {
  id: string;
  userCode: string;
  mobile: string;
  enabled: string;
  avatar: string | null;
  name: string | null;
  nickname: string | null;
  createTime: number;
  updateTime: number;
}

/** 从实体构造 VO（显式字段映射，绝不透传内部字段） */
export function toUserVo(entity: User): UserVo {
  return {
    id: entity.id,
    userCode: entity.userCode,
    mobile: entity.mobile,
    enabled: entity.enabled,
    avatar: entity.avatar,
    name: entity.name,
    nickname: entity.nickname,
    createTime: entity.createTime,
    updateTime: entity.updateTime,
  };
}
