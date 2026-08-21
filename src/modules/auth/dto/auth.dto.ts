// dto/create-role.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsString,
  IsArray,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
export type TerminalType = 'PC' | 'APP' | 'MINI_PROGRAM';

export enum RoleTypeEnum {
  ADMIN = 'ADMIN',
  NORMAL = 'NORMAL',
}
export class CreateRoleDto {
  @ApiProperty({ example: '系统管理员', description: '角色名称' })
  @IsNotEmpty()
  @IsString()
  roleName: string;

  @ApiProperty({ example: 'ADMIN', description: '所属系统' })
  @IsNotEmpty()
  @IsString()
  system: string;

  @ApiProperty({
    enum: RoleTypeEnum,
    example: 'ADMIN',
    description:
      '角色类型， ADMIN 管理员，这个角色默认有该系统的所有权限，NORMAL正常角色，要配置',
  })
  @IsEnum(RoleTypeEnum)
  roleType: RoleTypeEnum;

  @ApiPropertyOptional({ example: '拥有全部权限', description: '角色描述' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiPropertyOptional({ example: 'user456', description: '更新人ID' })
  @IsOptional()
  @IsString()
  updateUser?: string;
}

export class AssignResourcesDto {
  @ApiProperty({
    isArray: true,
    example: ['res_user_list', 'btn_user_delete'],
    description: '要分配的资源ID列表（全量覆盖）',
  })
  @IsArray()
  @IsString({ each: true })
  resourceIds: string[];

  @ApiProperty({ example: 'operator123', description: '操作人ID' })
  @IsNotEmpty()
  @IsString()
  operator: string;
}

export class RoleIdDto {
  @ApiProperty({ example: 'role_admin', description: '角色ID' })
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class RoleListQueryDto {
  @ApiPropertyOptional({
    example: '管理员',
    description: '角色名称（模糊搜索）',
  })
  @IsOptional()
  @IsString()
  roleName?: string;

  @ApiPropertyOptional({
    example: 'ADMIN',
    description: '所属系统（精确匹配）',
  })
  @IsOptional()
  @IsString()
  system?: string;

  @ApiPropertyOptional({
    example: 1,
    description: '当前页码（默认 1）',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: '每页条数（默认 10，最大 100）',
    name: 'pageSize', // 👈 明确指定 Swagger 字段名
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  pageSize: number = 10; // 👈 变量名改为 pageSize
}

export class UpdateRoleResoureDto {
  @ApiProperty({
    example: 'role_admin',
    description: '角色ID',
  })
  @IsNotEmpty()
  @IsString()
  roleId: string;

  @ApiProperty({
    isArray: true,
    example: ['oprsZkzJ7GSx_Dpk'],
    description: '菜单权限',
  })
  @IsArray()
  @IsOptional()
  resourceIds: string[];

  @ApiProperty({
    isArray: true,
    example: ['oprsZkzJ7GSx_Dpk'],
    description: '按装权限',
  })
  @IsArray()
  @IsOptional()
  elementIds: string[];
}

// 添加用户到角色 DTO
export class AssignUsersToRoleDto {
  @ApiProperty({
    example: 'role_admin',
    description: '角色ID',
  })
  @IsNotEmpty()
  @IsString()
  roleId: string;

  @ApiProperty({
    isArray: true,
    example: ['user_123', 'user_456'],
    description: '用户ID列表',
  })
  @IsArray()
  @IsString({ each: true })
  userIds: string[];
}

// 查询角色用户列表 DTO
export class QueryRoleUsersDto {
  @ApiProperty({
    example: 'role_admin',
    description: '角色ID',
  })
  @IsNotEmpty()
  @IsString()
  roleId: string;

  @ApiPropertyOptional({
    example: 'ADMIN',
    description: '所属系统（精确匹配）',
  })
  @IsOptional()
  @IsString()
  system?: string;

  @ApiPropertyOptional({
    example: '张三',
    description: '用户姓名（模糊搜索）',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'zhangsan',
    description: '用户账号（模糊搜索）',
  })
  @IsOptional()
  @IsString()
  userCode?: string;

  @ApiPropertyOptional({
    example: '13800138000',
    description: '手机号（模糊搜索）',
  })
  @IsOptional()
  @IsString()
  mobile?: string;

  @ApiPropertyOptional({
    example: 1,
    description: '当前页码（默认 1）',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: '每页条数（默认 10，最大 100）',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  pageSize: number = 10;
}
