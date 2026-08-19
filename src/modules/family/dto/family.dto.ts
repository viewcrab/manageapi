import {
  IsNotEmpty,
  IsString,
  MaxLength,
  IsOptional,
  IsInt,
  Min,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
export class CreateFamilyDto {
  @ApiProperty({
    description: '家庭名称',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  familyName: string;

  @IsString()
  @MaxLength(200)
  desc?: string;

  @IsString()
  @MaxLength(255)
  avatar?: string;

  @IsString()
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
  @IsNotEmpty()
  @IsString()
  familyId: string;
}

// 审核成员 DTO
export class AuditMemberDto {
  @ApiProperty({ description: '成员记录ID' })
  @IsNotEmpty()
  @IsString()
  memberId: string;

  @ApiProperty({ description: '审核状态：1-通过, 2-拒绝', enum: [1, 2] })
  @IsNotEmpty()
  status: 1 | 2;

  @ApiProperty({ description: '审核备注/原因', required: false })
  @IsOptional()
  @IsString()
  desc?: string;
}


