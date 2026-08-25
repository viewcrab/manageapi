// src/common/decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** JwtStrategy.validate 注入 req.user 的用户信息（token 载荷） */
export interface AuthUser {
  id: string;
  userCode: string;
  mobile?: string;
  token?: string;
}

/**
 * 注入当前登录用户对象。
 * 用法：@CurrentUser() user: AuthUser
 * 仅受保护的接口可用（配合 JwtAuthGuard；@Public 接口上取不到）。
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    return req.user;
  },
);

/**
 * 注入当前登录用户 ID，省去 @Req() + req.user.id 样板。
 * 用法：@CurrentUserId() userId: string
 */
export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    return req.user?.id ?? '';
  },
);
