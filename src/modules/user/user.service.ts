// modules/user/user.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { getTimeInt } from '@app/utils';
import { encryptPassword } from '@app/utils/md5';
import {
  CreateUserDto,
  UpdateUserDto,
  UpdateProfileDto,
  QueryUserDto,
} from './user.dto';
import { decryptWithPrivateKey } from '@app/utils/rsa.utils';
import { privateKey } from '@app/config/rsaKey';
import { WebSocketGatewayService } from '../websocket/websocket.gateway';
import { UserRepository } from './user.repository';
import { toUserVo, UserVo } from './vo/user.vo';

@Injectable()
export class UserService {
  constructor(
    // ✅ Repository 模式：只依赖 UserRepository，不再直接操作 TypeORM Repository
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
    private readonly webSocketGateway: WebSocketGatewayService,
  ) {}

  // 创建用户
  async create(dto: CreateUserDto): Promise<User> {
    // 检查用户账号是否已存在
    if (await this.userRepository.existsByUserCode(dto.userCode)) {
      throw new BadRequestException('用户账号已存在');
    }

    // 检查手机号是否已存在
    if (await this.userRepository.existsByMobile(dto.mobile)) {
      throw new BadRequestException('手机号已存在');
    }

    // 解密密码
    let decryptedPwd = dto.pwd;
    if (dto.pwd) {
      try {
        decryptedPwd = decryptWithPrivateKey(dto.pwd, privateKey);
      } catch {
        throw new BadRequestException('密码解密失败');
      }
    }

    const user = this.userRepository.create({
      ...dto,
      pwd: decryptedPwd ? encryptPassword(decryptedPwd) : undefined,
      enabled: dto.enabled || 'Y',
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    return this.userRepository.save(user);
  }

  // 更新用户
  async update(dto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findById(dto.id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 如果修改了手机号，检查是否与其他用户冲突
    if (dto.mobile && dto.mobile !== user.mobile) {
      const existingMobile = await this.userRepository.findByMobile(dto.mobile);
      if (existingMobile && existingMobile.id !== dto.id) {
        throw new BadRequestException('手机号已被其他用户使用');
      }
    }

    // 如果有密码，进行解密
    let decryptedPwd = dto.pwd;
    if (dto.pwd) {
      try {
        decryptedPwd = decryptWithPrivateKey(dto.pwd, privateKey);
      } catch {
        throw new BadRequestException('密码解密失败');
      }
    }

    Object.assign(user, {
      ...dto,
      // 传入新密码则加密存储；未传则保留原密文
      pwd: decryptedPwd ? encryptPassword(decryptedPwd) : user.pwd,
      updateTime: getTimeInt(),
    });

    return this.userRepository.save(user);
  }

  /**
   * 更新当前登录用户的个人资料（App「我的」页自助修改昵称/头像）。
   *
   * 只放行 nickname / avatar：账号、手机号、启用状态属于管理端字段，
   * 走 /api/user/update（@RequirePermission('user:manage')），这里放开会越权。
   * 用局部 update 而不是「加载实体 → save」：findById 不带 pwd（select:false），
   * 整实体 save 有把密码列写成空的风险（同类问题见 update() 里显式回填 pwd 的注释）。
   */
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserVo> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const patch: Partial<User> = { updateTime: getTimeInt() };
    if (dto.nickname !== undefined) patch.nickname = dto.nickname;
    if (dto.avatar !== undefined) patch.avatar = dto.avatar;
    await this.userRepository.update(userId, patch);

    return this.findOne(userId);
  }

  // 删除用户（软删除）
  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    await this.userRepository.softDelete(id);
  }

  // 获取用户列表（支持分页和搜索）
  async findAll(query: QueryUserDto) {
    const res = await this.userRepository.findList(query);
    return { ...res, list: res.list.map(toUserVo) };
  }

  // 获取用户详情
  async findOne(id: string): Promise<UserVo> {
    const user = await this.userRepository.findById(id);
    if (!user || user.enabled !== 'Y') {
      throw new NotFoundException('用户不存在');
    }
    return toUserVo(user);
  }

  // 帐号登录
  async loginPC(
    userCode: string,
    pwd: string,
  ): Promise<UserLoginToken | null | undefined> {
    const res = await this.userRepository.findByUserCodeAndPwd(
      userCode,
      encryptPassword(pwd),
    );
    if (res) {
      return {
        id: res.id,
        token: this.jwtService.sign(
          {
            id: res.id,
            userCode: res.userCode,
            mobile: res.mobile,
            tokenType: 'temp',
          },
          {
            secret: process.env.JWT_SECRET,
            expiresIn: '12h',
          },
        ),
        userCode: res.userCode,
        mobile: res.mobile,
        nickName: res.nickname,
      };
    }
  }

  async findUserCode(
    userCode: string,
    pwd: string,
  ): Promise<UserLoginToken | null | undefined> {
    const res = await this.userRepository.findByUserCodeAndPwd(
      userCode,
      encryptPassword(pwd),
    );
    if (!res) {
      throw new BadRequestException(`帐号不存在或密码不正确`);
    }
    if (res) {
      const jsonVal = JSON.parse(JSON.stringify(res)) as UserItem;

      const result = {
        id: jsonVal.id,
        refershToken: this.jwtService.sign(
          {
            id: jsonVal.id,
            userCode: jsonVal.userCode,
            mobile: jsonVal.userCode,
            tokenType: 'refershToken',
          },
          {
            secret: process.env.JWT_SECRET,
            expiresIn: '360d',
          },
        ),
        token: this.jwtService.sign(
          {
            id: jsonVal.id,
            userCode: jsonVal.userCode,
            mobile: jsonVal.userCode,
            tokenType: 'temp',
          },
          {
            secret: process.env.JWT_SECRET,
            expiresIn: '2h',
          },
        ),
        userCode: res.userCode,
        mobile: res.mobile,
        nickName: res.nickname,
        name: res.name,
        avatar: res.avatar,
      };

      const user = this.userRepository.create({
        ...jsonVal,
        appRefreshToken: result.refershToken,
      });
      await this.userRepository.update(user.id, user);
      return result;
    }
    return null;
  }

  // 退出登录：清除用户表中的 app_refresh_token，使刷新 token 流程失效
  async clearAppRefreshToken(userId: string): Promise<void> {
    if (!userId) return;
    await this.userRepository.update(userId, {
      appRefreshToken: null,
    } as any);
  }

  findUserMobile(mobile: string): Promise<User | null> {
    return this.userRepository.findByMobile(mobile);
  }

  findUserPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.userRepository.findByUserCodeAndPwd(
      userCode,
      encryptPassword(pwd),
    );
  }

  async register(params: UserRegisterParams): Promise<User | null | string> {
    if (await this.userRepository.existsByUserCode(params.userCode, 'Y')) {
      throw new BadRequestException(`帐号已存在`);
    }
    if (await this.userRepository.existsByMobile(params.mobile, 'Y')) {
      throw new BadRequestException(`手机号码已存在`);
    }

    // 单语句写入，无需事务包裹
    const user = this.userRepository.create({
      userCode: params.userCode,
      mobile: params.mobile,
      pwd: encryptPassword(params.pwd),
      enabled: 'Y',
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    return this.userRepository.save(user);
  }

  getOnlineUsers(page: number = 1, pageSize: number = 20, keyword?: string) {
    const onlineUsers = this.webSocketGateway.getOnlineUsers();

    let filtered = onlineUsers;

    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      filtered = onlineUsers.filter(
        (user) =>
          (user.userCode &&
            user.userCode.toLowerCase().includes(lowerKeyword)) ||
          (user.name && user.name.toLowerCase().includes(lowerKeyword)) ||
          (user.nickname && user.nickname.toLowerCase().includes(lowerKeyword)),
      );
    }

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const list = filtered.slice(start, end);

    return {
      list,
      total,
      page,
      pageSize,
      onlineCount: onlineUsers.length,
    };
  }
}
