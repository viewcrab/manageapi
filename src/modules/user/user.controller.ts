import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
  Req
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '@nestjs/passport';
import { generateRsaKeyPair } from '@app/utils/rsa.utils';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LoginDto, LoginBackDto, TokenLoginDto, TokenLoginBackDto } from './user.dto';
import { decryptWithPrivateKey } from '@app/utils/rsa.utils';
import { privateKey } from '@app/config/rsaKey';
import { JwtService } from '@nestjs/jwt';
@ApiTags('用户')
@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private jwtService: JwtService,
  ) {}
  @UseGuards(AuthGuard('jwt'))
  @Get('/query')
  getHello(@Request() req): string {
    // req.user 获取jwt.strategy vailate返回的值;
    return this.userService.getUserList();
  }

  @Get('/admin')
  async getAdmin(): Promise<UserLoginToken | null | undefined> {
    const res = await this.userService.findUserCode('admin', 'admin');
    return res;
  }

  @Post('/login')
  async login(@Body() data: LoginDto): Promise<LoginBackDto | undefined> {
    const pwd = decryptWithPrivateKey(data.pwd, privateKey);
    const res = await this.userService.findUserCode(data.userCode, pwd);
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
  getRsaKey() {
    return generateRsaKeyPair();
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/login/token')
  tokenLogin(@Req() req: ReqContext): string {
    const user = req.user;
    return this.jwtService.sign(
      {
        userId: user.userId,
        userCode: user.userCode,
        mobile: user.mobile,
        tokenType: 'temp',
      },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: '2h',
      },
    );
  }

  @Post('/login/pc')
  async loginPc(
    @Body() data: LoginDto,
  ): Promise<LoginBackDto | undefined | null> {
    const pwd = decryptWithPrivateKey(data.pwd, privateKey);
    const res = await this.userService.loginPC(data.userCode, pwd);
    return res;
  };
}
