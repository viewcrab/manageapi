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
})
export class FamilyModule {}
