import { Module } from '@nestjs/common';
import { FamilyService } from './family.service';
import { FamilyController } from './family.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Family } from './entities/family.entity';
import { FamilyMember } from './entities/family.member.entity';
import { UserService } from '../user/user.service';
import { User } from '@app/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from '../user/jwt.strategy';
@Module({
  imports: [TypeOrmModule.forFeature([Family, FamilyMember, User])],
  controllers: [FamilyController],
  providers: [FamilyService, UserService, JwtService, JwtStrategy],
})
export class FamilyModule {}
