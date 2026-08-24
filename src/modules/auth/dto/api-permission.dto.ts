// src/modules/auth/dto/api-permission.dto.ts
import { IsArray, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SaveApiPermissionsDto {
  @ApiProperty({
    example: ['role:create', 'role:update'],
    description: '接口权限码列表（与 @RequirePermission 声明一致，全量覆盖）',
  })
  @IsArray()
  @IsString({ each: true })
  permissionCodes: string[];
}

export class UpdateApiPermissionDto {
  @ApiPropertyOptional({
    example: '创建角色',
    description: '中文显示名',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: '允许创建角色（接口 POST /api/role/create）',
    description: '描述说明',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
