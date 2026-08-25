import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateQuickCodeDto {
  @ApiPropertyOptional({ description: '父节点ID（根节点不传）', example: 0 })
  @IsOptional()
  @IsInt()
  @Min(1)
  pid?: number; // 现在是 number

  @ApiProperty({ description: '快码组编码', example: 'APP_TYPE' })
  @IsString()
  @IsNotEmpty({ message: '快码组码不能为空' })
  @MaxLength(100, { message: '快码组码长度不能大于100' })
  groupCode: string | undefined;

  @ApiProperty({ description: '快码名称', example: '应用' })
  @IsString()
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100, { message: '分类名称文本长度不能大于100' })
  label: string | undefined;

  @ApiProperty({ description: '快码值', example: 'app' })
  @IsString()
  @IsNotEmpty({ message: '分类值不能为空' })
  @MaxLength(100, { message: '分类值文本长度不能大于100' })
  value: string | undefined;

  @ApiPropertyOptional({ description: '图标类名或路径' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: '描述文本长度不能大于255' })
  desc?: string;

  @ApiPropertyOptional({ description: '创建时间（时间戳）' })
  @IsOptional()
  createTime?: number; // 现在是 number

  @ApiPropertyOptional({ description: '更新时间（时间戳）' })
  @IsOptional()
  updateTime?: number; // 现在是 number
}

export class CreateQuickCodeGroupDto {
  @ApiProperty({ description: '快码组名称', example: '应用类型' })
  @IsString()
  @IsNotEmpty({ message: '快码组名称不能为空' })
  @MaxLength(100, { message: '快码组名称文本长度不能大于100' })
  groupLabel: string;

  @ApiProperty({ description: '快码组编码', example: 'APP_TYPE' })
  @IsString()
  @IsNotEmpty({ message: '快码组编码不能为空' })
  @MaxLength(100, { message: '快码组编码文本长度不能大于100' })
  groupValue: string;

  @ApiPropertyOptional({ description: '图标类名或路径' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: '描述文本长度不能大于255' })
  desc?: string;

  @ApiPropertyOptional({ description: '创建时间（时间戳）' })
  @IsOptional()
  createTime?: number; // 现在是 number

  @ApiPropertyOptional({ description: '更新时间（时间戳）' })
  @IsOptional()
  updateTime?: number; // 现在是 number
}

export class CategoryTreeItem {
  id: number | undefined;
  pid: number | null | undefined;
  label: string | undefined;
  value: string | undefined;
  path: string;
  icon?: string;
  desc?: string;
  children?: CategoryTreeItem[];
}

// 查询快码组列表 DTO
export class QueryQuickCodeGroupDto {
  @ApiPropertyOptional({ description: '快码组名称（模糊搜索）' })
  @IsOptional()
  @IsString()
  groupLabel?: string;

  @ApiPropertyOptional({ description: '快码组编码（精确匹配）' })
  @IsOptional()
  @IsString()
  groupValue?: string;

  @ApiPropertyOptional({
    description: '页码（默认 1）',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @IsInt()
  page?: number = 1;

  @ApiPropertyOptional({
    description: '每页条数（默认 10）',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @IsInt()
  pageSize?: number = 10;
}
