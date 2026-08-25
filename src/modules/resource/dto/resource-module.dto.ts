import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsIn,
} from 'class-validator';

export class CreateResourceModuleDto {
  @ApiProperty({ description: '模块名称', example: '用户管理' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: '所属系统（唯一）', example: 'USER' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  system: string;

  @ApiPropertyOptional({ description: '模块描述' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class UpdateResourceModuleDto {
  @ApiProperty({ description: '模块ID' })
  @IsNotEmpty()
  @IsString()
  id: string;

  @ApiPropertyOptional({ description: '模块名称' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  // system 不可修改，不包含在更新 DTO 中

  @ApiPropertyOptional({ description: '模块描述' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class QueryResourceModuleDto {
  @ApiPropertyOptional({ description: '模块名称（模糊搜索）' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '所属系统（精确匹配）' })
  @IsOptional()
  @IsString()
  system?: string;

  @ApiPropertyOptional({ description: '页码', example: 1 })
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', example: 10 })
  @IsOptional()
  pageSize?: number = 10;
}

export class ModuleIdDto {
  @ApiProperty({ description: '模块ID' })
  @IsNotEmpty()
  @IsString()
  id: string;
}
