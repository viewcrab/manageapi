import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { getTimeInt } from '@app/utils';
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private dataSource: DataSource,
    // 👈 注入
  ) { }

  getUserList(): string {
    return 'userList';
  }

  // 帐号登录
  async loginPC(
    userCode: string,
    pwd: string,
  ): Promise<UserLoginToken | null | undefined> {
    const res = await this.userRepository.findOneBy({ userCode, pwd });
    if (res) {
      return {
        token: this.jwtService.sign(
          {
            userId: res.id,
            userCode: res.userCode,
            mobile: res.userCode,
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
    const res = await this.userRepository.findOneBy({ userCode });
    if (!res) {
      throw new BadRequestException(`帐号不存在`);
    }
    if (pwd && pwd !== res.pwd) {
      throw new BadRequestException(`密码错误`);
    }
    if (res) {
      const jsonVal = JSON.parse(JSON.stringify(res)) as UserItem;
      return {
        refershToken: this.jwtService.sign(
          {
            userId: jsonVal.id,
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
            userId: jsonVal.id,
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
      };
    }
    return null;
  }
  findUserMobile(mobile: string): Promise<User | null> {
    return this.userRepository.findOneBy({ mobile });
  }
  findUserPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.userRepository.findOneBy({ userCode, pwd });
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
        pwd: params.pwd,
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
}
