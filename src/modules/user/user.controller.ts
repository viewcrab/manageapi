import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '@nestjs/passport';
import { generateRsaKeyPair } from '@app/utils/rsa.utils';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LoginDto, LoginBackDto } from './user.dto';
import { decryptWithPrivateKey }  from '@app/utils/rsa.utils';
import { privateKey, publicKey }  from '@app/config/rsaKey';
@ApiTags('用户')
@Controller('/api/user')
export class UserController {
  constructor(private readonly userService: UserService) { }
  @UseGuards(AuthGuard('jwt'))
  @Get('/query')
  getHello(@Request() req): string {
    // req.user 获取jwt.strategy vailate返回的值;
    return this.userService.getUserList();
  }

  @Get('/admin')
  async getAdmin(): Promise<ApiResult<UserLoginToken | null>> {
    const res = await this.userService.loginUserCode('admin', '123456789');
    if (res) {
      return {
        code: 0,
        data: res,
        msg: '成功',
        timestamp: new Date().getTime(),
      };
    }
    return {
      code: 1,
      data: null,
      msg: '失败',
      timestamp: new Date().getTime(),
    };
  }

  @Post('/login')
  async login(@Body() data: LoginDto): Promise<LoginBackDto | undefined> {
    const pwd = decryptWithPrivateKey(data.userCode, publicKey);
    const res = await this.userService.findUserCode(data.userCode);
    if (res) {
      return res;
    }
  }

  @Post('/register')
  async register(@Body() data: UserRegisterParams) {
    return {
      code: 0,
      data: await this.userService.register(data), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }
  @Get('/rsa')
  getRsaKey(@Body() data: UserRegisterParams) {
    return {
      code: 0,
      data: generateRsaKeyPair(), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }
}
