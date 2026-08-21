// src/modules/audit/enums/audit-status.enum.ts
export enum AuditStatus {
  DRAFT = 0,      // 草稿
  PENDING = 1,    // 待审核
  IN_PROGRESS = 2, // 审核中
  APPROVED = 3,   // 已通过
  REJECTED = 4,   // 已驳回
  WITHDRAWN = 5,  // 已撤回
  ABANDONED = 6,  // 已废弃
  REVOKED = 7,    // 已撤销（被新版本覆盖）
}

export const AuditStatusMap = {
  [AuditStatus.DRAFT]: '草稿',
  [AuditStatus.PENDING]: '待审核',
  [AuditStatus.IN_PROGRESS]: '审核中',
  [AuditStatus.APPROVED]: '已通过',
  [AuditStatus.REJECTED]: '已驳回',
  [AuditStatus.WITHDRAWN]: '已撤回',
  [AuditStatus.ABANDONED]: '已废弃',
  [AuditStatus.REVOKED]: '已撤销',
};

export const AuditStatusColors = {
  [AuditStatus.DRAFT]: 'default',
  [AuditStatus.PENDING]: 'orange',
  [AuditStatus.IN_PROGRESS]: 'blue',
  [AuditStatus.APPROVED]: 'green',
  [AuditStatus.REJECTED]: 'red',
  [AuditStatus.WITHDRAWN]: 'gold',
  [AuditStatus.ABANDONED]: 'default',
  [AuditStatus.REVOKED]: 'default',
};


// src/modules/audit/enums/node-strategy.enum.ts
export enum NodeStrategy {
  ANY = 'ANY',   // 任一人通过即可
  ALL = 'ALL',   // 全部通过
}

export const NodeStrategyMap = {
  [NodeStrategy.ANY]: '任一人通过',
  [NodeStrategy.ALL]: '全部通过',
};


// src/modules/audit/enums/node-type.enum.ts
export enum NodeType {
  START = 'START',
  APPROVE = 'APPROVE',
  TRANSFER = 'TRANSFER',
  END = 'END',
}

export const NodeTypeMap = {
  [NodeType.START]: '开始节点',
  [NodeType.APPROVE]: '审核节点',
  [NodeType.TRANSFER]: '转发节点',
  [NodeType.END]: '结束节点',
};


// src/modules/audit/enums/notification-type.enum.ts
export enum NotificationType {
  TO_AUDIT = 'TO_AUDIT',     // 需要审核
  TO_VIEW = 'TO_VIEW',       // 需要查看
  FINISHED = 'FINISHED',     // 审核完成
  REJECTED = 'REJECTED',     // 审核驳回
  RESUBMIT = 'RESUBMIT',     // 重新提交
}

export const NotificationTypeMap = {
  [NotificationType.TO_AUDIT]: '审核任务通知',
  [NotificationType.TO_VIEW]: '查看通知',
  [NotificationType.FINISHED]: '审核完成通知',
  [NotificationType.REJECTED]: '审核驳回通知',
  [NotificationType.RESUBMIT]: '重新提交通知',
};