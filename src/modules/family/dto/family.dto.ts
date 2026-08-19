import {
  IsNotEmpty,
  IsString,
  MaxLength,
  IsOptional,
  IsInt,
  IsIn,
  Min,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
export class CreateFamilyDto {
  @ApiProperty({ description: '家庭名称' })
  @IsNotEmpty({ message: '家庭名称不能为空' })
  @IsString({ message: '家庭名称必须是字符串' })
  @MaxLength(50, { message: '家庭名称不能超过50个字符' })
  familyName: string;

  @IsOptional()
  @IsString({ message: '描述必须是字符串' })
  @MaxLength(200, { message: '描述不能超过200个字符' })
  desc?: string;

  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  @MaxLength(255, { message: '头像URL不能超过255个字符' })
  avatar?: string;

  @IsOptional()
  @IsString({ message: '家主ID必须是字符串' })
  ownerId: string;
}

export class ownerDto {
  userCode: string;
  id: string;
  name: string;
  nickName: string;
  avatar: string;
}

export class FamilyResponseDto {
  id: number;
  name: string;
  desc?: string;
  avatar?: string;
  createdAt: Date;
  owner: ownerDto;
  memberCount?: number; // ✅ 新增：家庭成员数量
}
export class QueryFamilyDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  pageSize: number = 10;

  @IsOptional()
  @Length(1, 30)
  keyword?: string;
}

export class InviteFamilyMemberDto {
  @IsNotEmpty()
  @IsString()
  familyId: string;

  @IsNotEmpty()
  @IsString()
  uesrId: string;
}

// 批量邀请用户加入家庭
export class BatchInviteFamilyMemberDto {
  @IsNotEmpty()
  @IsString()
  familyId: string;

  @IsNotEmpty()
  @IsString({ each: true })
  userIds: string[];
}

// 申请加入家庭
export class ApplyFamilyMemberDto {
  @IsNotEmpty({ message: '家庭ID不能为空' })
  @IsString({ message: '家庭ID必须是字符串' })
  familyId: string;
}
// 审核成员 DTO
export class AuditMemberDto {
  @ApiProperty({ description: '成员记录ID' })
  @IsNotEmpty({ message: '成员记录ID不能为空' })
  @IsString({ message: '成员记录ID必须是字符串' })
  memberId: string;

  @ApiProperty({ description: '审核状态：1-通过, 2-拒绝', enum: [1, 2] })
  @IsNotEmpty({ message: '审核状态不能为空' })
  @IsIn([1, 2], { message: '审核状态必须是1(通过)或2(拒绝)' })
  status: 1 | 2;

  @ApiProperty({ description: '审核备注/原因', required: false })
  @IsOptional()
  @IsString({ message: '备注必须是字符串' })
  desc?: string;
}

