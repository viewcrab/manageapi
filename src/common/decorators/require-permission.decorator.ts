import { SetMetadata } from '@nestjs/common';

export const REQUIRE_PERMISSION_KEY = 'requirePermission';
/**
 * 接口权限码装饰器。
 * 在方法上标注 `@RequirePermission('role:create', 'role:update')` 后，
 * 全局 PermissionGuard 会校验当前用户（ADMIN 角色除外）是否拥有任一权限码。
 * 权限码需与「菜单管理」中 ELEMENT 类型资源的 `resourceCode` 完全一致。
 */
export const RequirePermission = (...permissions: string[]) =>
  SetMetadata(REQUIRE_PERMISSION_KEY, permissions);
