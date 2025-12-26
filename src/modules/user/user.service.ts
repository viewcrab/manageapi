import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { JwtService } from '@nestjs/jwt';
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>, 
    private jwtService: JwtService,
    // 👈 注入
  ) {}

  getUserList(): string {
    return 'userList';
  }
  async findUserCode(userCode: string): Promise<string | null | undefined> {
    const res = await this.userRepository.findOneBy({ userCode });
    if (res) {
      return this.jwtService.sign(res);
    }
    return '';
  }
  findUserMobile(mobile: string): Promise<User | null> {
    return this.userRepository.findOneBy({ mobile });
  }
  findUserPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.userRepository.findOneBy({ userCode, pwd });
  }
}
