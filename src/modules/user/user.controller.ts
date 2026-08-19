import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
  Req,
} from '@nestjs/common';
import { UserService } from './user.service';
import { QrLoginService } from './qr-login.service';
import { AuthGuard } from '@nestjs/passport';
import {
  generateRsaKeyPair,
  decryptWithPrivateKey,
  decryptWithPrivateKeyFlutter
} from '@app/utils/rsa.utils';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import {
  LoginDto,
  LoginBackDto,
  CreateUserDto,
  UpdateUserDto,
  QueryUserDto,
  UserIdDto,
  QrLoginDto,
} from './user.dto';
import { privateKey } from '@app/config/rsaKey';
import { JwtService } from '@nestjs/jwt';
import { PermissionCacheService } from '../auth/permission-cache.service';

@ApiTags('用户管理')
@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private jwtService: JwtService,
    private permissionCacheService: PermissionCacheService,
    private readonly qrLoginService: QrLoginService,
  ) {}

  @Post('/create')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '创建用户' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: '用户创建成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateUserDto, @Req() req: ReqContext) {
    const userId = req.user?.id;
    return this.userService.create(dto, userId);
  }

  @Post('/update')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '更新用户' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: '用户更新成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Body() dto: UpdateUserDto, @Req() req: ReqContext) {
    const userId = req.user?.id;
    return this.userService.update(dto, userId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除用户' })
  @ApiResponse({ status: 200, description: '用户删除成功' })
  async remove(@Param('id') id: string, @Req() req: ReqContext) {
    const userId = req.user?.id;
    return this.userService.remove(id, userId);
  }

  @Get('/query')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '获取用户列表（支持分页和搜索）' })
  @ApiQuery({ name: 'userCode', required: false, type: String })
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'mobile', required: false, type: String })
  @ApiQuery({ name: 'system', required: false, type: String })
  @ApiQuery({
    name: 'keyword',
    required: false,
    type: String,
    description: '通用关键字（OR 匹配 userCode/name/mobile）',
  })
  @ApiQuery({
    name: 'excludeUserId',
    required: false,
    type: String,
    description: '需要排除的用户 id（传值则排除该用户，不传则不排除）',
  })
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
            },
          },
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
  @ApiResponse({
    status: 200,
    description: '返回登录信息',
    schema: {
      properties: {
        refershToken: { type: 'string', description: '刷新token' }, 
        token: { type: 'string', description: '临时token' },  
        userCode: { type: 'string', description: '用户账号' },
        mobile: { type: 'string', description: '手机号' },
        nickName: { type: 'string', description: '昵称' },
      },
    },
  })
  async login(@Body() data: LoginDto): Promise<LoginBackDto | undefined> {
    const pwd = decryptWithPrivateKeyFlutter(data.pwd, privateKey);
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
        id: user.id,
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
    // 登录成功后，缓存用户权限
    if (res && res.token) {
      // 从 token 中解析 userId
      const decoded = this.jwtService.decode(res.token);
      if (decoded && decoded.userId) {
        await this.permissionCacheService.cacheUserPermissions(decoded.userId);
      }
    }

    return res;
  }

  @Post('/login/qr/create')
  @ApiOperation({ summary: '创建扫码登录会话（返回一次性 ticket）' })
  async createQrSession() {
    return this.qrLoginService.create();
  }

  @Get('/login/qr/status')
  @ApiOperation({ summary: '轮询扫码登录状态（confirmed 时下发 PC token）' })
  @ApiQuery({ name: 'ticket', required: true, type: String })
  async getQrStatus(@Query('ticket') ticket: string) {
    return this.qrLoginService.getStatus(ticket);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/login/qr/scan')
  @ApiOperation({ summary: 'App 扫码后标记已扫码（PC 端显示待确认）' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async scanQr(@Body() dto: QrLoginDto, @Req() req: ReqContext) {
    return this.qrLoginService.scan(dto.ticket, req.user?.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/login/qr/confirm')
  @ApiOperation({ summary: 'App 确认登录（PC 端随后轮询拿到 token）' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async confirmQr(@Body() dto: QrLoginDto, @Req() req: ReqContext) {
    return this.qrLoginService.confirm(dto.ticket, req.user?.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/logout')
  @ApiOperation({ summary: '退出登录（清除 app_refresh_token）' })
  @ApiResponse({ status: 200, description: '退出成功' })
  async logout(@Req() req: ReqContext) {
    await this.userService.clearAppRefreshToken(req.user?.id);
    return { message: '退出成功' };
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/permissions')
  @ApiOperation({ summary: '获取当前用户权限' })
  @ApiResponse({ status: 200, description: '返回用户权限列表' })
  async getUserPermissions(@Req() req: ReqContext) {
    const userId = req.user?.id;
    if (!userId) {
      return { code: 401, message: '未登录' };
    }

    const permissions =
      await this.permissionCacheService.getUserPermissions(userId);
    return {
      code: 200,
      data: permissions,
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/permissions/refresh')
  @ApiOperation({ summary: '刷新当前用户权限缓存' })
  @ApiResponse({ status: 200, description: '刷新成功' })
  async refreshUserPermissions(@Req() req: ReqContext) {
    const userId = req.user?.id;
    if (!userId) {
      return { code: 401, message: '未登录' };
    }

    const permissions =
      await this.permissionCacheService.cacheUserPermissions(userId);
    return {
      code: 200,
      message: '刷新成功',
      data: permissions,
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/menu-tree')
  @ApiOperation({ summary: '获取当前用户的菜单树' })
  @ApiQuery({
    name: 'system',
    required: false,
    type: String,
    description: '系统标识，如：system',
  })
  @ApiResponse({ status: 200, description: '返回菜单树' })
  async getUserMenuTree(
    @Req() req: ReqContext,
    @Query('system') system?: string,
  ) {
    const userId = req.user?.id;
    const menuTree = await this.permissionCacheService.getUserMenuTree(
      userId,
      system,
    );
    return menuTree;
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/message')
  @ApiOperation({ summary: '获取当前用户信息' })
  @ApiResponse({ status: 200, description: '获取当前用户信息' })
  async getUserMessage(@Req() req: ReqContext) {
    return await this.userService.findOne(req.user?.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/online')
  @ApiOperation({ summary: '获取在线用户列表' })
  @ApiResponse({ status: 200, description: '获取在线用户列表' })
  @ApiQuery({ name: 'page', required: false, description: '页码', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, description: '每页数量', example: 20 })
  @ApiQuery({ name: 'keyword', required: false, description: '搜索关键词（userCode/name/nickname）' })
  async getOnlineUsers(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('keyword') keyword?: string,
  ) {
    return await this.userService.getOnlineUsers(page, pageSize, keyword);
  }

  // ============================================================
  //  ✅ 新增：取消扫码登录
  // ============================================================
  @UseGuards(AuthGuard('jwt'))
  @Post('/login/qr/cancel')
  @ApiOperation({ summary: '取消扫码登录会话（PC 端关闭页面时调用）' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async cancelQr(@Body() dto: QrLoginDto) {
    await this.qrLoginService.cancel(dto.ticket);
    return { success: true };
  }

  // ============================================================
  //  ✅ 新增：手动清理过期会话（管理接口）
  // ============================================================
  @UseGuards(AuthGuard('jwt'))
  @Post('/login/qr/cleanup')
  @ApiOperation({ summary: '清理过期的扫码会话' })
  async cleanupQr() {
    const cleaned = await this.qrLoginService.cleanupExpired();
    return { cleaned };
  }
}