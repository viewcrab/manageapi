import { Module } from '@nestjs/common';
import { FamilyService } from './family.service';
import { FamilyController } from './family.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Family } from './entities/family.entity';
import { FamilyMember } from './entities/family.member.entity';
import { UserModule } from '../user/user.module';
import { FamilyRepository } from './family.repository';
import { FamilyMemberRepository } from './family-member.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Family, FamilyMember]), UserModule],
  controllers: [FamilyController],
  providers: [FamilyService, FamilyRepository, FamilyMemberRepository],
  // BillingModule 依赖它做「家庭账本」的成员校验 + userIds 解析（唯一鉴权入口）
  exports: [FamilyService],
})
export class FamilyModule {}
