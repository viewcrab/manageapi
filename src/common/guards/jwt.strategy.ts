// src/common/guards/jwt.strategy.ts
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor() {
    super({
      // ✅ 改进1：支持多种 token 提取方式（Header / Cookie / Query）
      jwtFromRequest: ExtractJwt.fromExtractors([
        JwtStrategy.extractFromHeader, // 自定义 Header 提取
        ExtractJwt.fromAuthHeaderAsBearerToken(), // Bearer Token
        ExtractJwt.fromUrlQueryParameter('token'), // Query 参数
        ExtractJwt.fromAuthHeaderWithScheme('Bearer'), // 标准 Bearer
      ]),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET as string,
      passReqToCallback: true,
    });

    // ✅ 启动时校验配置
    if (!process.env.JWT_SECRET) {
      this.logger.error('❌ JWT_SECRET 未配置！请检查环境变量');
      throw new Error('JWT_SECRET is required');
    }

    const tokenName = process.env.TOKEN_NAME || 'x-access-token';
    this.logger.log(`✅ JWT 策略初始化完成，Token 名称: ${tokenName}`);
  }

  /**
   * ✅ 自定义 Header 提取器
   * 支持从指定 Header 提取 token，不区分大小写
   * 如果 TOKEN_NAME 未配置，默认使用 'x-access-token'
   */
  private static extractFromHeader(req: Request): string | null {
    if (!req || !req.headers) {
      return null;
    }

    // 获取配置的 token 名称，默认 x-access-token
    const tokenName = (
      process.env.TOKEN_NAME || 'x-access-token'
    ).toLowerCase();

    // 尝试所有可能的变体（不区分大小写）
    const possibleNames = [
      tokenName,
      tokenName.toLowerCase(),
      tokenName.toUpperCase(),
      // 常见变体
      'authorization',
      'x-access-token',
      'access-token',
      'token',
    ];

    for (const name of possibleNames) {
      const value = req.headers[name];
      if (value && typeof value === 'string' && value.length > 0) {
        // 如果值是 'Bearer xxx' 格式，提取 token
        if (value.startsWith('Bearer ')) {
          return value.substring(7).trim();
        }
        return value.trim();
      }
    }

    return null;
  }

  /**
   * ✅ 校验并提取 payload
   * 因为启用了 passReqToCallback，第一个参数是 req
   */
  validate(req: Request, payload: TokenData) {
    // 1. 提取 token（使用与 jwtFromRequest 相同的逻辑）
    const token = this.extractToken(req);

    if (!token) {
      this.logger.warn(`[JWT] 未找到 token，路径: ${req.url}`);
      throw new UnauthorizedException('Token 未提供');
    }

    // 2. 校验 tokenType
    if (!payload.tokenType) {
      this.logger.warn(`[JWT] token 缺少 tokenType，用户: ${payload.userCode}`);
      throw new UnauthorizedException('Token 格式无效');
    }

    // 3. 刷新 token 只能用于刷新接口
    if (
      payload.tokenType === 'refershToken' &&
      !this.isRefreshEndpoint(req.url)
    ) {
      this.logger.warn(
        `[JWT] 刷新 token 被用于非刷新接口: ${req.url}，用户: ${payload.userCode}`,
      );
      throw new UnauthorizedException('Token 类型不匹配');
    }

    // 4. 校验必要字段
    if (!payload.id || !payload.userCode) {
      this.logger.warn(
        `[JWT] token 缺少必要字段: id=${payload.id}, userCode=${payload.userCode}`,
      );
      throw new UnauthorizedException('Token 数据不完整');
    }

    // 5. 返回用户信息（注入到 req.user）
    return {
      id: payload.id,
      userCode: payload.userCode,
      mobile: payload.mobile,
      token, // 原始 token，供后续使用（如刷新）
    };
  }

  /**
   * ✅ 从请求中提取 token（与 jwtFromRequest 保持一致）
   */
  private extractToken(req: Request): string | null {
    const tokenName = (
      process.env.TOKEN_NAME || 'x-access-token'
    ).toLowerCase();

    // 尝试从自定义 Header 提取
    const headerValue = req.headers[tokenName];
    if (headerValue && typeof headerValue === 'string') {
      if (headerValue.startsWith('Bearer ')) {
        return headerValue.substring(7).trim();
      }
      return headerValue.trim();
    }

    // 尝试从 Authorization Header 提取
    const authHeader = req.headers.authorization;
    if (authHeader && typeof authHeader === 'string') {
      if (authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7).trim();
      }
    }

    // 尝试从 Query 参数提取
    if (req.query && req.query.token) {
      return String(req.query.token).trim();
    }

    return null;
  }

  /**
   * ✅ 判断是否为刷新 token 端点
   */
  private isRefreshEndpoint(url: string): boolean {
    const refreshPaths = [
      '/api/user/login/token',
      '/api/auth/refresh',
      '/api/token/refresh',
    ];
    return refreshPaths.some((path) => url.includes(path));
  }
}

// ✅ 导出 token 名称常量，供其他模块使用
export const TOKEN_HEADER_NAME = process.env.TOKEN_NAME || 'x-access-token';
