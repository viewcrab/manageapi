import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Like } from 'typeorm';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { getTimeInt } from '@app/utils';
import { encryptPassword } from '@app/utils/md5';
import { CreateUserDto, UpdateUserDto, QueryUserDto } from './user.dto';
import { decryptWithPrivateKey } from '@app/utils/rsa.utils';
import { privateKey } from '@app/config/rsaKey';
import { WebSocketGatewayService } from '../websocket/websocket.gateway';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private dataSource: DataSource,
    private webSocketGateway: WebSocketGatewayService,
  ) {}

  // 创建用户
  async create(dto: CreateUserDto, operatorId?: string): Promise<User> {
    // 检查用户账号是否已存在
    const existingUser = await this.userRepository.findOneBy({
      userCode: dto.userCode,
    });
    if (existingUser) {
      throw new BadRequestException('用户账号已存在');
    }

    // 检查手机号是否已存在
    const existingMobile = await this.userRepository.findOneBy({
      mobile: dto.mobile,
    });
    if (existingMobile) {
      throw new BadRequestException('手机号已存在');
    }

    // 解密密码
    let decryptedPwd = dto.pwd;
    if (dto.pwd) {
      try {
        decryptedPwd = decryptWithPrivateKey(dto.pwd, privateKey);
      } catch (error) {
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
  async update(dto: UpdateUserDto, operatorId?: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id: dto.id });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 如果修改了手机号，检查是否与其他用户冲突
    if (dto.mobile && dto.mobile !== user.mobile) {
      const existingMobile = await this.userRepository.findOneBy({
        mobile: dto.mobile,
      });
      if (existingMobile && existingMobile.id !== dto.id) {
        throw new BadRequestException('手机号已被其他用户使用');
      }
    }

    // 如果有密码，进行解密
    let decryptedPwd = dto.pwd;
    if (dto.pwd) {
      try {
        decryptedPwd = decryptWithPrivateKey(dto.pwd, privateKey);
      } catch (error) {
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

  // 删除用户（软删除）
  async remove(id: string, operatorId?: string): Promise<void> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    user.enabled = 'N';
    user.updateTime = getTimeInt();
    await this.userRepository.save(user);
  }

  // 获取用户列表（支持分页和搜索）
  async findAll(query: QueryUserDto) {
    const { userCode, name, mobile, system, keyword, excludeUserId, page = 1, pageSize = 10 } = query;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.pwd') // 显式选择密码字段
      .where('user.enabled = :enabled', { enabled: 'Y' });

    // 排除指定用户（传值则排除，不传则不排除）
    if (excludeUserId) {
      qb.andWhere('user.id != :excludeUserId', { excludeUserId });
    }

    // 通用关键字：OR 匹配 userCode/name/nickname/mobile 任一字段
    // 与下方三个独立字段互不干扰；admin 后台精确筛选（不传 keyword）行为不变
    if (keyword) {
      qb.andWhere(
        `(user.userCode LIKE :kw OR user.name LIKE :kw OR user.nickname LIKE :kw OR user.mobile LIKE :kw)`,
        { kw: `%${keyword}%` },
      );
    }

    // 按用户账号模糊搜索
    if (userCode) {
      qb.andWhere('user.userCode LIKE :userCode', {
        userCode: `%${userCode}%`,
      });
    }

    // 按姓名模糊搜索
    if (name) {
      qb.andWhere('user.name LIKE :name', {
        name: `%${name}%`,
      });
    }

    // 按手机号模糊搜索
    if (mobile) {
      qb.andWhere('user.mobile LIKE :mobile', {
        mobile: `%${mobile}%`,
      });
    }

    const [items, total] = await qb
      .orderBy('user.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // 密码已改为 MD5 密文存储（单向不可逆），不再下发，置空即可
    const list = items.map((user) => ({
      ...user,
      pwd: '',
    }));

    return {
      list,
      total,
      page,
      pageSize,
      code: 200,
    };
  }

  // 获取用户详情
  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOneBy({ id, enabled: 'Y' });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return user;
  }

  getUserList(): string {
    return 'userList';
  }

  // 帐号登录
  async loginPC(
    userCode: string,
    pwd: string,
  ): Promise<UserLoginToken | null | undefined> {
    const res = await this.userRepository.findOneBy({
      userCode,
      pwd: encryptPassword(pwd),
    });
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
    const res = await this.userRepository.findOneBy({
      userCode,
      pwd: encryptPassword(pwd),
    });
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
      this.userRepository.update(user.id, user);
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
    return this.userRepository.findOneBy({ mobile });
  }

  findUserPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.userRepository.findOneBy({
      userCode,
      pwd: encryptPassword(pwd),
    });
  }

  async register(params: UserRegisterParams): Promise<User | null | string> {
    const [userCodeRes, mobileUser] = await Promise.all([
      this.userRepository.findOneBy({
        userCode: params.userCode,
        enabled: 'Y',
      }),
      this.userRepository.findOneBy({
        mobile: params.mobile,
        enabled: 'Y',
      }),
    ]);
    if (userCodeRes) {
      throw new BadRequestException(`帐号已存在`);
    }
    if (mobileUser) {
      throw new BadRequestException(`手机号码已存在`);
    }
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. 创建主用户
      const user = this.userRepository.create({
        userCode: params.userCode,
        mobile: params.mobile,
        pwd: encryptPassword(params.pwd),
        enabled: 'Y',
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      const savedUser = await queryRunner.manager.save(user);
      await queryRunner.commitTransaction();
      return savedUser;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(`注册失败，请重试: ${error}`);
    } finally {
      await queryRunner.release();
    }
  }

  async getOnlineUsers(page: number = 1, pageSize: number = 20, keyword?: string) {
    const onlineUsers = this.webSocketGateway.getOnlineUsers();
    
    let filtered = onlineUsers;
    
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      filtered = onlineUsers.filter(user => 
        (user.userCode && user.userCode.toLowerCase().includes(lowerKeyword)) ||
        (user.name && user.name.toLowerCase().includes(lowerKeyword)) ||
        (user.nickname && user.nickname.toLowerCase().includes(lowerKeyword))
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
