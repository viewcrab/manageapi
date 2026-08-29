// src/modules/employee/employee.constants.ts
/**
 * 员工模块常量：状态枚举、附件分类、操作类型、工号前缀。
 * 与快码数据（docs/dml/employee_quick_code.sql）保持一致。
 */

/** 状态枚举 */
export const EMPLOYEE_STATUS = {
  PROBATION: 'probation', // 试用期
  ACTIVE: 'active', // 在职
  RESIGNED: 'resigned', // 离职
} as const;

/** 状态显示名映射 */
export const EMPLOYEE_STATUS_LABEL: Record<string, string> = {
  probation: '试用期',
  active: '在职',
  resigned: '离职',
};

/** 附件分类 */
export const ATTACHMENT_CATEGORY = {
  ID_CARD: 'id_card',
  EDUCATION: 'education',
  CONTRACT: 'contract',
  PHOTO: 'photo',
  RESUME: 'resume',
  SOCIAL_SECURITY: 'social_security',
  BANK_CARD: 'bank_card',
  HEALTH_REPORT: 'health_report',
  OFFER: 'offer',
  OTHERS: 'others',
} as const;

/** 附件分类显示名 */
export const ATTACHMENT_CATEGORY_LABEL: Record<string, string> = {
  id_card: '身份证',
  education: '学历证书',
  contract: '劳动合同',
  photo: '证件照',
  resume: '简历',
  social_security: '社保卡',
  bank_card: '银行卡',
  health_report: '体检报告',
  offer: '录用通知书',
  others: '其他',
};

/** 操作类型 */
export const EMPLOYEE_ACTION = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  RESIGN: 'resign',
  RESTORE: 'restore',
  ATTACHMENT_UPLOAD: 'attachment_upload',
  ATTACHMENT_DELETE: 'attachment_delete',
} as const;

/** 操作类型显示名 */
export const EMPLOYEE_ACTION_LABEL: Record<string, string> = {
  create: '创建员工',
  update: '更新员工',
  delete: '删除员工',
  resign: '员工离职',
  restore: '恢复员工',
  attachment_upload: '上传附件',
  attachment_delete: '删除附件',
};

/** 工号前缀 */
export const EMPLOYEE_NO_PREFIX = 'EMP';
