import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoryDto {
  @ApiPropertyOptional({ description: '父分类ID（根分类不传）', example: 0 })
  @IsOptional()
  @IsInt()
  @Min(1)
  pid?: number; // 现在是 number

  @ApiProperty({ description: '分类名称', example: '教育' })
  @IsString()
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100, { message: '分类名称文本长度不能大于100' })
  label: string;

  @ApiProperty({ description: '分类值', example: 'education' })
  @IsString()
  @IsNotEmpty({ message: '分类值不能为空' })
  @MaxLength(100, { message: '分类值文本长度不能大于100' })
  value: string;

  @ApiPropertyOptional({ description: '图标类名或路径' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @ApiPropertyOptional({ description: '分类描述' })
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
  id: number;
  pid: number | null;
  label: string;
  value: string;
  path: string;
  icon?: string;
  desc?: string;
  children?: CategoryTreeItem[];
}
