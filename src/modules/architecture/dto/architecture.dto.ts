import {
  IsNotEmpty,
  IsString,
  MaxLength,
  IsOptional,
  IsArray,
  ArrayNotEmpty,
  IsInt,
  Min,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateArchitectureDto {
  @ApiProperty({ description: '架构名称' })
  @IsNotEmpty({ message: '架构名称不能为空' })
  @IsString({ message: '架构名称必须是字符串' })
  @MaxLength(100, { message: '架构名称不能超过100个字符' })
  name: string;

  @IsOptional()
  @IsString({ message: '父架构ID必须是字符串' })
  parentId?: string;

  @IsOptional()
  @IsString({ message: '描述必须是字符串' })
  @MaxLength(500, { message: '描述不能超过500个字符' })
  desc?: string;

  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  @MaxLength(255, { message: '头像URL不能超过255个字符' })
  avatar?: string;

  @IsOptional()
  @IsString()
  ownerId?: string; // 可选：创建时显式指定负责人（不传则不设负责人，成员通过“添加成员”加入）
}

export class UpdateArchitectureDto {
  @ApiProperty({ description: '架构ID' })
  @IsNotEmpty({ message: '架构ID不能为空' })
  @IsString({ message: '架构ID必须是字符串' })
  id: string;

  @IsOptional()
  @IsString({ message: '架构名称必须是字符串' })
  @MaxLength(100, { message: '架构名称不能超过100个字符' })
  name?: string;

  @IsOptional()
  @IsString({ message: '父架构ID必须是字符串' })
  parentId?: string;

  @IsOptional()
  @IsString({ message: '描述必须是字符串' })
  @MaxLength(500, { message: '描述不能超过500个字符' })
  desc?: string;

  @IsOptional()
  @IsString({ message: '头像必须是字符串' })
  @MaxLength(255, { message: '头像URL不能超过255个字符' })
  avatar?: string;
}

export class AssignArchitectureUsersDto {
  @ApiProperty({ description: '用户ID数组' })
  @IsArray({ message: 'userIds 必须是数组' })
  @ArrayNotEmpty({ message: '至少选择一个用户' })
  @IsString({ each: true, message: 'userIds 元素必须是字符串' })
  userIds: string[];
}

export class QueryArchitectureMembersDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  pageSize: number = 20;
}

export class SetMemberRoleDto {
  @ApiProperty({ description: '角色：owner 负责人 / admin 管理员 / member 成员' })
  @IsIn(['owner', 'admin', 'member'], { message: '角色不合法' })
  role: 'owner' | 'admin' | 'member';
}
