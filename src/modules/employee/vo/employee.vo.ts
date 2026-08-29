// src/modules/employee/vo/employee.vo.ts
/**
 * 员工模块响应 VO：对外接口契约，显式字段映射，不透传敏感字段。
 */

/** 用户简要信息 */
export interface UserBriefVo {
  id: string;
  userCode: string;
  name: string | null;
  mobile: string;
  avatar: string | null;
}

/** 架构简要信息 */
export interface ArchitectureBriefVo {
  id: string;
  name: string;
}

/** 上级简要信息 */
export interface SupervisorBriefVo {
  userId: string;
  employeeNo: string;
  userCode: string;
  name: string | null;
}

/** 员工列表项 */
export interface EmployeeVo {
  userId: string;
  employeeNo: string;
  entryDate: string;
  status: string;
  statusLabel: string;
  positionCode: string | null;
  positionLabel: string | null;
  user: UserBriefVo | null;
  architecture: ArchitectureBriefVo | null;
  supervisor: SupervisorBriefVo | null;
  gmtCreate: Date;
  gmtModified: Date;
}

/** 员工附件 VO */
export interface EmployeeAttachmentVo {
  id: string;
  userId: string;
  category: string;
  categoryLabel: string | null;
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string | null;
  description: string | null;
  isRequired: number;
  fileUrl: string;
  gmtCreate: Date;
}

/** 员工详情 */
export interface EmployeeDetailVo extends EmployeeVo {
  resignDate: string | null;
  positionLevelCode: string | null;
  positionLevelLabel: string | null;
  workPhone: string | null;
  workEmail: string | null;
  bankName: string | null;
  bankBranch: string | null;
  bankAccountName: string | null;
  bankProvince: string | null;
  bankCity: string | null;
  /** 银行卡脱敏：只保留后4位，如 ****1234 */
  bankCardMasked: string | null;
  emergencyContact: string | null;
  emergencyPhone: string | null;
  emergencyRelation: string | null;
  attachments: EmployeeAttachmentVo[];
  subordinates: EmployeeVo[];
}

/** 员工操作日志 VO */
export interface EmployeeLogVo {
  id: string;
  userId: string;
  operatorId: string;
  action: string;
  actionLabel: string | null;
  beforeData: object | null;
  afterData: object | null;
  remark: string | null;
  gmtCreate: Date;
}

/** 用户检查结果 */
export interface CheckUserVo {
  available: boolean;
  userId: string;
  userCode: string;
  name: string | null;
  mobile: string;
  message: string;
}
