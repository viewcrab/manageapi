import { IsNotEmpty, IsString, MaxLength, IsOptional, IsInt, Min, Length } from 'class-validator';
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
  owner: ownerDto; // 家主信息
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

// 申请加入家庭
export class ApplyFamilyMemberDto {
  @IsNotEmpty()
  @IsString()
  familyId: string;
}