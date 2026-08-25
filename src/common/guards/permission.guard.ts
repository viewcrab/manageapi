// src/common/guards/permission.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_PERMISSION_KEY } from '@app/common/decorators/require-permission.decorator';
import { PermissionCacheService } from '@app/modules/auth/permission-cache.service';

/**
 * 接口权限守卫（配合 @RequirePermission 装饰器使用）。
 * - 未标注权限码 → 放行（仅需登录，由 JwtAuthGuard 把关）
 * - 标注了权限码 → 校验当前用户是否拥有任一权限码；ADMIN 角色（超级管理员）直接放行
 *
 * 作为全局守卫注册时须在 JwtAuthGuard 之后（先认证填充 req.user，再校验权限码）。
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  private readonly logger = new Logger(PermissionGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredCodes = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredCodes || requiredCodes.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    if (!request.user?.id) {
      throw new UnauthorizedException('请先登录');
    }

    const userId: string = request.user.id;

    // 超级管理员（ADMIN 角色）放行，保留原有 AdminGuard 语义
    if (await this.permissionCache.isAdminUser(userId)) {
      return true;
    }

    if (
      await this.permissionCache.hasAnyPermissionByCodes(userId, requiredCodes)
    ) {
      return true;
    }

    this.logger.warn(
      `[Permission] 权限不足: 用户=${request.user.userCode ?? userId}, 需要=${requiredCodes.join(',')}`,
    );
    throw new ForbiddenException('没有权限访问该接口');
  }
}
