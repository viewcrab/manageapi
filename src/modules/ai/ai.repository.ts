// ai.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@app/entities/user.entity';

/**
 * AI 模块仓储层：封装本模块用到的数据访问。
 * 当前仅需查询用户 enabled 状态用于鉴权转发，Service 不再直接触碰 Repository。
 */
@Injectable()
export class AiRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /** 查询用户 enabled 状态（'Y'/'N'；查不到返回 null） */
  findEnabledById(id: string): Promise<{ enabled?: string } | null> {
    return this.userRepo.findOne({
      where: { id },
      select: ['enabled'],
    });
  }
}
