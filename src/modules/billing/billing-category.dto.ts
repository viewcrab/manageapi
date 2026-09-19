import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';

/** 归属筛选：system = 公共分类，user = 用户私有分类 */
export type BillingCategorySourceFilter = 'system' | 'user';

export class CreateBillingCategoryDto {
  @ApiProperty({ example: '早餐', description: '分类名称（同一归属下唯一）' })
  @IsString({ message: '分类名称必须是字符串' })
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100, { message: '分类名称不能超过100个字符' })
  name: string;

  @ApiPropertyOptional({
    example: 'bcX1y2Z3aB4cD5e6',
    description: '父分类ID，顶级分类不传',
  })
  @IsOptional()
  @IsString({ message: '父分类ID必须是字符串' })
  @MaxLength(16, { message: '父分类ID不能超过16个字符' })
  parentId?: string | null;

  @ApiPropertyOptional({ example: '🍜', description: '图标（emoji 或类名）' })
  @IsOptional()
  @IsString({ message: '图标必须是字符串' })
  @MaxLength(50, { message: '图标不能超过50个字符' })
  icon?: string;

  @ApiPropertyOptional({ example: 0, description: '排序，越小越靠前' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '排序必须是整数' })
  @Min(0, { message: '排序不能小于0' })
  sort?: number;
}

/**
 * 更新分类：全部字段可选，只改传入的。
 *
 * ⚠️ 必须用 PartialType 而不是 extends CreateBillingCategoryDto —— 否则 name 会成为必填，
 * 而「只移动分类层级、不改名」是合法操作（service 里 `dto.name?.trim()` 已按可选实现）。
 *
 * parentId 是三态语义：
 *   字段不传   = 不改父级
 *   null      = 移到顶级
 *   '<id>'    = 挂到该父级下
 * 所以前端要移动分类必须显式传 parentId（哪怕是 null）。
 */
export class UpdateBillingCategoryDto extends PartialType(
  CreateBillingCategoryDto,
) {
  @ApiProperty({ example: 'bcX1y2Z3aB4cD5e6', description: '分类ID' })
  @IsString({ message: '分类ID必须是字符串' })
  @IsNotEmpty({ message: '分类ID不能为空' })
  id: string;
}

export class QueryBillingCategoryDto {
  @ApiPropertyOptional({ example: '餐', description: '分类名称模糊搜索' })
  @IsOptional()
  @IsString({ message: '关键词必须是字符串' })
  @MaxLength(100, { message: '关键词不能超过100个字符' })
  keyword?: string;

  @ApiPropertyOptional({
    enum: ['system', 'user'],
    description: '归属：system=公共分类，user=用户私有分类',
  })
  @IsOptional()
  @IsIn(['system', 'user'], { message: '归属只能是 system 或 user' })
  source?: BillingCategorySourceFilter;

  @ApiPropertyOptional({ description: '归属用户ID（精确匹配）' })
  @IsOptional()
  @IsString({ message: '用户ID必须是字符串' })
  @MaxLength(255, { message: '用户ID不能超过255个字符' })
  userId?: string;
}
