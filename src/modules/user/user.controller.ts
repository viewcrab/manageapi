import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { UserService } from './user.service';
import { QrLoginService } from './qr-login.service';
import {
  generateRsaKeyPair,
  decryptWithPrivateKey,
  decryptWithPrivateKeyFlutter,
} from '@app/utils/rsa.utils';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import {
  LoginDto,
  LoginBackDto,
  CreateUserDto,
  UpdateUserDto,
  UpdateProfileDto,
  QueryUserDto,
  UserIdDto,
  QrLoginDto,
} from './user.dto';
import { privateKey } from '@app/config/rsaKey';
import { JwtService } from '@nestjs/jwt';
import { PermissionCacheService } from '../auth/permission-cache.service';
import { Public } from '@app/common/decorators/public.decorator';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';
import {
  CurrentUser,
  CurrentUserId,
} from '@app/common/decorators/current-user.decorator';
import type { AuthUser } from '@app/common/decorators/current-user.decorator';

@ApiTags('用户管理')
@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private jwtService: JwtService,
    private permissionCacheService: PermissionCacheService,
    private readonly qrLoginService: QrLoginService,
  ) {}

  @RequirePermission('user:manage')
  @Post('/create')
  @ApiOperation({ summary: '创建用户' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: '用户创建成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  @RequirePermission('user:manage')
  @Post('/update')
  @ApiOperation({ summary: '更新用户' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: '用户更新成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Body() dto: UpdateUserDto) {
    return this.userService.update(dto);
  }

  /**
   * 更新个人资料（当前登录用户自助）。
   * 不加 @RequirePermission —— 普通用户改自己的昵称/头像不该要 user:manage；
   * userId 只从登录态取，请求体里不接受 id，杜绝改别人的资料。
   */
  @Post('/profile')
  @ApiOperation({ summary: '更新个人资料（昵称/头像，当前登录用户自助）' })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({ status: 200, description: '返回更新后的用户信息' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateProfile(
    @Body() dto: UpdateProfileDto,
    @CurrentUserId() userId: string,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @RequirePermission('user:manage')
  @Delete(':id')
  @ApiOperation({ summary: '删除用户' })
  @ApiParam({ name: 'id', type: String, description: '用户ID' })
  @ApiResponse({ status: 200, description: '用户删除成功' })
  async remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }

  @Get('/query')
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
  @ApiOperation({ summary: '获取用户详情' })
  @ApiQuery({ name: 'id', required: true, type: String })
  @ApiResponse({ status: 200, description: '返回用户详情' })
  async findOne(@Query() query: UserIdDto) {
    return this.userService.findOne(query.id);
  }

  @Get('/admin')
  @ApiOperation({ summary: '获取 admin 用户信息（调试用）' })
  async getAdmin(): Promise<UserLoginToken | null | undefined> {
    const res = await this.userService.findUserCode('admin', 'admin123');
    return res;
  }
  @Public()
  @Post('/login')
  @ApiOperation({ summary: 'App 端登录（RSA 加密密码）' })
  @ApiBody({ type: LoginDto })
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

  @Public()
  @Post('/register')
  @ApiOperation({ summary: '注册用户' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userCode', 'mobile', 'pwd'],
      properties: {
        userCode: {
          type: 'string',
          description: '用户账号',
          example: 'zhangsan',
        },
        mobile: {
          type: 'string',
          description: '手机号',
          example: '13800138000',
        },
        pwd: { type: 'string', description: '密码（RSA加密后）' },
      },
    },
  })
  async register(@Body() data: UserRegisterParams) {
    return await this.userService.register(data);
  }

  @Public()
  @Get('/rsa')
  @ApiOperation({ summary: '获取 RSA 密钥对' })
  getRsaKey() {
    return generateRsaKeyPair();
  }

  @Get('/login/token')
  @ApiOperation({ summary: '获取临时 token（有效期 2 小时）' })
  tokenLogin(@CurrentUser() user: AuthUser): string {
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
  @Public()
  @Post('/login/pc')
  @ApiOperation({ summary: 'PC 端登录（RSA 加密密码）' })
  @ApiBody({ type: LoginDto })
  async loginPc(
    @Body() data: LoginDto,
  ): Promise<LoginBackDto | undefined | null> {
    // /login/pc 历史契约：digest=SHA-256、mgf1=SHA-1（node-forge 管理端）。
    // WebCrypto/Dart 等标准 OAEP 客户端使用 SHA-256/SHA-256，解密失败时回退兼容。
    let pwd: string;
    try {
      pwd = decryptWithPrivateKey(data.pwd, privateKey);
    } catch {
      pwd = decryptWithPrivateKeyFlutter(data.pwd, privateKey);
    }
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

  @Public()
  @Post('/login/qr/create')
  @ApiOperation({ summary: '创建扫码登录会话（返回一次性 ticket）' })
  async createQrSession() {
    return this.qrLoginService.create();
  }

  @Public()
  @Get('/login/qr/status')
  @ApiOperation({ summary: '轮询扫码登录状态（confirmed 时下发 PC token）' })
  @ApiQuery({ name: 'ticket', required: true, type: String })
  async getQrStatus(@Query('ticket') ticket: string) {
    return this.qrLoginService.getStatus(ticket);
  }

  @Post('/login/qr/scan')
  @ApiOperation({ summary: 'App 扫码后标记已扫码（PC 端显示待确认）' })
  @ApiBody({ type: QrLoginDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async scanQr(@Body() dto: QrLoginDto, @CurrentUserId() userId: string) {
    return this.qrLoginService.scan(dto.ticket, userId);
  }

  @Post('/login/qr/confirm')
  @ApiOperation({ summary: 'App 确认登录（PC 端随后轮询拿到 token）' })
  @ApiBody({ type: QrLoginDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async confirmQr(@Body() dto: QrLoginDto, @CurrentUserId() userId: string) {
    return this.qrLoginService.confirm(dto.ticket, userId);
  }

  @Post('/logout')
  @ApiOperation({ summary: '退出登录（清除 app_refresh_token）' })
  @ApiResponse({ status: 200, description: '退出成功' })
  async logout(@CurrentUserId() userId: string) {
    await this.userService.clearAppRefreshToken(userId);
    return { message: '退出成功' };
  }

  @Get('/permissions')
  @ApiOperation({ summary: '获取当前用户权限' })
  @ApiResponse({ status: 200, description: '返回用户权限列表' })
  async getUserPermissions(@CurrentUserId() userId: string) {
    return await this.permissionCacheService.getUserPermissions(userId);
  }

  @Post('/permissions/refresh')
  @ApiOperation({ summary: '刷新当前用户权限缓存' })
  @ApiResponse({ status: 200, description: '刷新成功' })
  async refreshUserPermissions(@CurrentUserId() userId: string) {
    return await this.permissionCacheService.cacheUserPermissions(userId);
  }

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
    @CurrentUserId() userId: string,
    @Query('system') system?: string,
  ) {
    const menuTree = await this.permissionCacheService.getUserMenuTree(
      userId,
      system,
    );
    return menuTree;
  }

  @Get('/api-permissions')
  @ApiOperation({ summary: '获取当前用户的接口权限码（独立于菜单的接口权限）' })
  @ApiResponse({ status: 200, description: '返回接口权限码列表' })
  async getUserApiPermissions(@CurrentUserId() userId: string) {
    const codes =
      await this.permissionCacheService.getUserApiPermissionCodes(userId);
    return { codes };
  }

  @Get('/message')
  @ApiOperation({ summary: '获取当前用户信息' })
  @ApiResponse({ status: 200, description: '获取当前用户信息' })
  async getUserMessage(@CurrentUserId() userId: string) {
    return await this.userService.findOne(userId);
  }

  @Get('/online')
  @ApiOperation({ summary: '获取在线用户列表' })
  @ApiResponse({ status: 200, description: '获取在线用户列表' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页数量',
    example: 20,
  })
  @ApiQuery({
    name: 'keyword',
    required: false,
    type: String,
    description: '搜索关键词（userCode/name/nickname）',
  })
  getOnlineUsers(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('keyword') keyword?: string,
  ) {
    return this.userService.getOnlineUsers(page, pageSize, keyword);
  }

  // ============================================================
  //  ✅ 新增：取消扫码登录
  // ============================================================
  @Post('/login/qr/cancel')
  @ApiOperation({ summary: '取消扫码登录会话（PC 端关闭页面时调用）' })
  @ApiBody({ type: QrLoginDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async cancelQr(@Body() dto: QrLoginDto) {
    await this.qrLoginService.cancel(dto.ticket);
    return { success: true };
  }

  // ============================================================
  //  ✅ 新增：手动清理过期会话（管理接口）
  // ============================================================
  @Post('/login/qr/cleanup')
  @ApiOperation({ summary: '清理过期的扫码会话' })
  async cleanupQr() {
    const cleaned = await this.qrLoginService.cleanupExpired();
    return { cleaned };
  }
}
