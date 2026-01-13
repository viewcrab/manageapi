@nestjs/common  可导出的异常类
| 异常类 | HTTP 状态码 | 用途说明 |
|--------|-------------|--------|
| `BadRequestException` | 400 | 请求参数错误、格式无效等 |
| `UnauthorizedException` | 401 | 未认证（缺少或无效 token） |
| `NotFoundException` | 404 | 资源未找到（如 ID 不存在） |
| `ForbiddenException` | 403 | 有权限但被禁止访问（如角色不足） |
| `NotAcceptableException` | 406 | 内容协商失败（如不支持的 Accept 类型） |
| `RequestTimeoutException` | 408 | 请求超时 |
| `ConflictException` | 409 | 资源冲突（如邮箱已注册） |
| `GoneException` | 410 | 资源已永久删除 |
| `PayloadTooLargeException` | 413 | 请求体过大 |
| `UnsupportedMediaTypeException` | 415 | 不支持的媒体类型（如上传非 JSON） |
| `UnprocessableEntityException` | 422 | 语义错误（如验证通过但业务逻辑失败）✅ 常用于表单/DTO 验证后业务校验 |
| `InternalServerErrorException` | 500 | 服务器内部错误（通用兜底） |
| `NotImplementedException` | 501 | 接口未实现 |
| `ServiceUnavailableException` | 503 | 服务不可用（如依赖宕机） |


# mysql事创建副表的实例逻辑
``` 

import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { UserInfo } from '../../entities/user.info.entity';
import { JwtService } from '@nestjs/jwt';
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserInfo)
    private userInfoRepository: Repository<UserInfo>,
    private jwtService: JwtService,
    private dataSource: DataSource,
    // 👈 注入
  ) { }

 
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
      });
      const savedUser = await queryRunner.manager.save(user);
      // 2. 创建用户副表（用户信息）
      const profile = this.userInfoRepository.create({
        userCode: params.userCode,
        userPhone: params.mobile,
        avatar: '',
        userId: savedUser.id, // 关联主表 ID
      });
      await queryRunner.manager.save(profile);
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

```

