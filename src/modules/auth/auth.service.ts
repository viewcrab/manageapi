import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  // 验证用户（登录用）
  async validateUser(userCode: string, pwd: string) {
    const res = await this.userService.findUserPwd(userCode, pwd);
    // if (user && await bcrypt.compare(password, user.password)) {
    //   const { password, ...result } = user; // 剔除密码
    //   return result;
    // }
    return res;
  }

  // 登录成功后生成 Token
  async login(user: any) {
    const payload = { email: user.email, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: user.id, email: user.email, nickname: user.nickname },
    };
  }
}