// dto/create-role.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsArray,
  IsEnum,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
export type TerminalType = 'PC' | 'APP' | 'MINI_PROGRAM';

export enum TerminalTypeEnum {
  PC = 'PC',
  MOBILE = 'MOBILE',
  TABLET = 'TABLET',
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
    isArray: true,
    enum: TerminalTypeEnum,
    example: ['PC'],
    description: '适用终端类型',
  })
  @IsArray()
  @IsEnum(TerminalTypeEnum, { each: true })
  roleType: TerminalType[];

  @ApiPropertyOptional({ example: '拥有全部权限', description: '角色描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'user123', description: '创建人ID' })
  @IsNotEmpty()
  @IsString()
  createUser: string;
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiProperty({ example: 'user456', description: '更新人ID' })
  updateUser: string;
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
