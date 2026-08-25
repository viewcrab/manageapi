import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumberString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

// ==================== 应用基础信息 DTO ====================

export class CreateAppDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用名称', example: '我的App' })
  appName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用编码', example: 'my_app' })
  appCode: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用类型（快码 value）', example: 'app' })
  appType: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用描述' })
  description?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '图标文件 id（file_record.id）' })
  iconFileId?: string;
}

export class UpdateAppDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用ID' })
  id: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用名称', example: '我的App' })
  appName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用编码', example: 'my_app' })
  appCode?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: '应用类型（快码 value）',
    example: 'app',
  })
  appType?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用描述' })
  description?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '图标文件 id（file_record.id）' })
  iconFileId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '是否启用：Y / N', example: 'Y' })
  enabled?: 'Y' | 'N';
}

export class QueryAppDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用名称（模糊搜索）' })
  appName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用编码（模糊搜索）' })
  appCode?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '应用类型（快码 value，精确匹配）' })
  appType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: '页码', example: 1, default: 1 })
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: '每页条数', example: 10, default: 10 })
  pageSize?: number = 10;
}

// ==================== 应用版本 DTO ====================

export class CreateAppVersionDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用ID' })
  appId: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '版本号', example: '1.0.0' })
  version: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '更新内容 / changelog' })
  updateContent?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '包文件 id（file_record.id）' })
  packageFileId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '访问 URL（h5 等）' })
  accessUrl?: string;
}

export class UpdateAppVersionDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '版本ID' })
  id: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '版本号', example: '1.0.0' })
  version?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '更新内容 / changelog' })
  updateContent?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '包文件 id（file_record.id）' })
  packageFileId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '访问 URL（h5 等）' })
  accessUrl?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '是否启用：Y / N', example: 'Y' })
  enabled?: 'Y' | 'N';
}

export class QueryAppVersionDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '应用ID' })
  appId: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: '页码', example: 1, default: 1 })
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiPropertyOptional({ description: '每页条数', example: 10, default: 10 })
  pageSize?: number = 10;
}
