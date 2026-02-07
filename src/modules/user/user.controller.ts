import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '@nestjs/passport';
import { generateRsaKeyPair, decryptWithPrivateKey } from '@app/utils/rsa.utils';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { 
  LoginDto, 
  LoginBackDto, 
  CreateUserDto, 
  UpdateUserDto, 
  QueryUserDto,
  UserIdDto,
} from './user.dto';
import { privateKey } from '@app/config/rsaKey';
import { JwtService } from '@nestjs/jwt';

@ApiTags('用户管理')
@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private jwtService: JwtService,
  ) {}

  @Post('/create')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '创建用户' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: '用户创建成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateUserDto, @Req() req: ReqContext) {
    const userId = req.user?.userId;
    return this.userService.create(dto, userId);
  }

  @Post('/update')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '更新用户' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: '用户更新成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Body() dto: UpdateUserDto, @Req() req: ReqContext) {
    const userId = req.user?.userId;
    return this.userService.update(dto, userId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除用户' })
  @ApiResponse({ status: 200, description: '用户删除成功' })
  async remove(@Param('id') id: string, @Req() req: ReqContext) {
    const userId = req.user?.userId;
    return this.userService.remove(id, userId);
  }

  @Get('/query')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '获取用户列表（支持分页和搜索）' })
  @ApiQuery({ name: 'userCode', required: false, type: String })
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'mobile', required: false, type: String })
  @ApiQuery({ name: 'system', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 10 })
  @ApiResponse({ 
    status: 200, 
    description: '返回分页用户列表',
    schema: {
      properties: {
        data: { 
          type: 'array', 
          items: { 
            type: 'object',
            properties: {
              id: { type: 'string' },
              userCode: { type: 'string' },
              name: { type: 'string' },
              nickname: { type: 'string' },
              mobile: { type: 'string' },
              enabled: { type: 'string' },
              createTime: { type: 'number' },
            }
          } 
        },
        total: { type: 'number' },
        page: { type: 'number' },
        pageSize: { type: 'number' },
      },
    },
  })
  async findAll(@Query() query: QueryUserDto) {
    return this.userService.findAll(query);
  }

  @Get('/detail')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '获取用户详情' })
  @ApiQuery({ name: 'id', required: true, type: String })
  @ApiResponse({ status: 200, description: '返回用户详情' })
  async findOne(@Query() query: UserIdDto) {
    return this.userService.findOne(query.id);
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
      data: await this.userService.register(data),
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
