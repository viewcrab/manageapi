// src/common/guards/jwt-auth.guard.ts
import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  Logger,
  // ❌ 移除 Reflector 从这里导入
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';  // ✅ 从 @nestjs/core 导入
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '@app/common/decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private reflector: Reflector) {  // ✅ 现在可以正常使用了
    super();
  }

  canActivate(context: ExecutionContext) {
    // 检查是否有 @Public 装饰器
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()]
    );

    if (isPublic) {
      this.logger.debug(`[JWT] 公开接口: ${context.getHandler().name}`);
      return true;  // 跳过认证
    }

    // 需要认证的接口
    const request = context.switchToHttp().getRequest();
    this.logger.debug(`[JWT] 认证请求: ${request.method} ${request.url}`);

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      const message = this.getErrorMessage(info);
      this.logger.warn(`[JWT] 认证失败: ${message}`);
      throw new UnauthorizedException(message);
    }
    return user;
  }

  private getErrorMessage(info: any): string {
    if (!info) return '请先登录';
    
    const messages: Record<string, string> = {
      TokenExpiredError: '登录已过期，请重新登录',
      JsonWebTokenError: '无效的访问令牌',
      NotBeforeError: '令牌尚未生效',
    };
    
    return messages[info.name] || '请先登录';
  }
}