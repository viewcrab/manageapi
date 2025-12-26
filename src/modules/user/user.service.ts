import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>, // 👈 注入
  ) {}

  getUserList(): string {
    return 'userList';
  }
  findUserCode(userCode: string): Promise<User | null> {
    return this.userRepository.findOneBy({ userCode });
  }
  findUserMobile(mobile: string): Promise<User | null> {
    return this.userRepository.findOneBy({ mobile });
  }
  findUserPwd(userCode: string, pwd: string): Promise<User | null> {
    return this.userRepository.findOneBy({ userCode, pwd });
  }
}
