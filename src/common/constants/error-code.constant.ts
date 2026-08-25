/**
 * 全局业务错误码定义
 *
 * 分层约定（与 HTTP 状态码解耦，便于前端按 code 判断业务语义）：
 * - 200-599：HTTP 语义对齐
 * - 1001-1999：用户模块
 * - 2001-2999：权限/角色/资源
 * - 3001-3999：文件
 * - 4001-4999：家庭/成员
 * - 5001-5999：账单
 * - 6001-6999：博客
 * - -1：未分类的未知异常
 */
export enum ErrorCode {
  // ==================== HTTP 语义 ====================
  SUCCESS = 200,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_ERROR = 500,

  // ==================== 用户错误 1001-1999 ====================
  USER_NOT_FOUND = 1001,
  USER_ALREADY_EXISTS = 1002,
  USER_DISABLED = 1003,
  PASSWORD_ERROR = 1004,
  PASSWORD_DECRYPT_FAILED = 1005,
  TOKEN_INVALID = 1006,
  TOKEN_EXPIRED = 1007,

  // ==================== 权限错误 2001-2999 ====================
  PERMISSION_DENIED = 2001,
  ROLE_NOT_FOUND = 2002,
  RESOURCE_NOT_FOUND = 2003,

  // ==================== 文件错误 3001-3999 ====================
  FILE_NOT_FOUND = 3001,
  FILE_UPLOAD_FAILED = 3002,
  FILE_EXPIRED = 3003,

  // ==================== 家庭错误 4001-4999 ====================
  FAMILY_NOT_FOUND = 4001,
  FAMILY_MEMBER_EXISTS = 4002,
  FAMILY_MEMBER_NOT_FOUND = 4003,

  // ==================== 账单错误 5001-5999 ====================
  BILLING_NOT_FOUND = 5001,

  // ==================== 博客错误 6001-6999 ====================
  BLOG_ARTICLE_NOT_FOUND = 6001,
  BLOG_TOPIC_NOT_FOUND = 6002,
  BLOG_COMMENT_NOT_FOUND = 6003,

  // ==================== 未知异常 ====================
  UNKNOWN_ERROR = -1,
}
