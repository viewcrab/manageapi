// src/modules/swagger-auth/swagger-auth.controller.ts
import {
  Body,
  Controller,
  HttpCode,
  Logger,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ApiExcludeController } from '@nestjs/swagger';
import { User } from '@app/entities/user.entity';
import { encryptPassword } from '@app/utils/md5';
import { Public } from '@app/common/decorators/public.decorator';
import {
  SWAGGER_AUTH_COOKIE,
} from '@app/common/middleware/swagger-auth.middleware';

interface SwaggerLoginBody {
  userCode?: string;
  password?: string;
}

/**
 * Swagger 文档登录接口
 * 校验方式与 UserService.findUserCode 一致（userCode + 明文 pwd 经 md5('viewcrabuser'+pwd) 加密后查库），
 * 登录成功后签发 access token 并种下 Cookie，供 api-docs 页面访问使用。
 */
@ApiExcludeController() // 不在接口文档中展示
@Controller('/api-docs')
@Public()
export class SwaggerAuthController {
  private readonly logger = new Logger(SwaggerAuthController.name);

  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  @Post('/login')
  @HttpCode(200)
  async login(
    @Body() body: SwaggerLoginBody,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userCode = body?.userCode?.trim();
    const password = body?.password;

    if (!userCode || !password) {
      throw new UnauthorizedException('请输入账号和密码');
    }

    const user = await this.userRepository.findOneBy({
      userCode,
      pwd: encryptPassword(password),
      enabled: 'Y',
    });

    if (!user) {
      this.logger.warn(
        `[SwaggerLogin] 登录失败，账号不存在或密码错误: ${userCode}`,
      );
      throw new UnauthorizedException('账号或密码错误');
    }

    const token = this.jwtService.sign(
      {
        id: user.id,
        userCode: user.userCode,
        mobile: user.mobile,
        tokenType: 'temp',
      },
      { secret: process.env.JWT_SECRET, expiresIn: '2h' },
    );

    res.cookie(SWAGGER_AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 2 * 60 * 60 * 1000,
      path: '/',
    });

    this.logger.log(`[SwaggerLogin] 登录成功: ${userCode}`);
    return { code: 0, message: '登录成功' };
  }
}
