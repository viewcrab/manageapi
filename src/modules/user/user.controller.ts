import { Controller, Get } from '@nestjs/common';
import { UserService } from './user.service';


@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
  ) {}

  @Get('/query')
  getHello(): string {
    return this.userService.getUserList();
  }

  @Get('/admin')
  async getAdmin(): Promise<ApiResult<string | null>> {
    const res = await this.userService.findUserCode('admin');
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

  @Get('/login')
  async login(): Promise<ApiResult<string | null | undefined>> {
    const res = await this.userService.findUserCode('admin');
    if (res) {
      return {
        code: 0,
        data: res, //this.jwtService.sign(res) process.env.JWT_SECRET,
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
}
