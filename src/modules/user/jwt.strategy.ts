// auth/jwt.strategy.ts
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromHeader(process.env.TOKEN_NAME as string),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET as string, // 应与 JwtModule 中一致
      passReqToCallback: true,
    });
  }

  // 注意：因为启用了 passReqToCallback，第一个参数是 req
  validate(req: Request, payload: TokenData) {
    // 从 header 中手动取出原始 token
    // console.log('req---------------------');
    // console.log(req.url);
    // console.log(payload);
    const token = req.headers[process.env.TOKEN_NAME as string] as string;

    if (!token) {
      throw new UnauthorizedException('Token not found');
    }

    if (!payload.tokenType) {
      throw new UnauthorizedException('token无效');
    }
    if (
      payload.tokenType === 'refershToken' &&
      req.url !== '/api/user/login/token'
    ) {
      throw new UnauthorizedException('token无效');
    }

    // 你可以在这里做额外校验，比如检查 token 是否在黑名单中
    // 返回你希望注入到 req.user 的数据，包括 token 本身
    return {
      userCode: payload.userCode,
      userId: payload.userId,
      mobile: payload.mobile,
      token, // 👈 把原始 token 也返回
    };
  }
}
