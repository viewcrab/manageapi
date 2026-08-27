import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 确认入库（手动转永久）DTO
 * 无论原 permanentIntent 是 Y 还是 N 都允许调用。
 */
export class ConfirmDto {
  @ApiProperty({ description: '临时文件 token 或记录ID' })
  @IsString()
  @IsNotEmpty({ message: 'tempId 不能为空' })
  tempId: string;
}

/** 地址类型：
 * perm-anon 免登录永久 / perm-auth 登录永久
 * temp-auth 1 小时登录 / temp-anon 1 小时免登
 */
export type AddressType = 'perm-anon' | 'perm-auth' | 'temp-auth' | 'temp-anon';

/** 生成地址 DTO：为储存区文件创建一条 token 型地址（未生成无法访问） */
export class CreateAddressDto {
  @ApiProperty({ description: '储存区文件ID' })
  @IsString()
  @IsNotEmpty({ message: 'id 不能为空' })
  id: string;

  @ApiProperty({
    description:
      '地址类型：perm-anon 免登录永久 / perm-auth 登录永久(?token=) / temp-auth 1小时登录 / temp-anon 1小时免登',
    enum: ['perm-anon', 'perm-auth', 'temp-auth', 'temp-anon'],
    example: 'perm-anon',
  })
  @IsIn(['perm-anon', 'perm-auth', 'temp-auth', 'temp-anon'], {
    message: 'type 必须是 perm-anon/perm-auth/temp-auth/temp-anon',
  })
  type: AddressType;
}

/**
 * 批量生成访问地址 DTO
 * type=temp  → 2 小时临时地址（每条创建一个令牌）
 * type=permanent → 永久地址（无时限）
 */
export class BatchAccessDto {
  @ApiProperty({
    description: '文件ID列表',
    type: [String],
    example: ['file_1'],
  })
  @IsArray()
  @ArrayNotEmpty({ message: 'ids 不能为空' })
  @IsString({ each: true })
  ids: string[];

  @ApiProperty({
    description: '地址类型：temp-2小时临时地址 / permanent-永久地址',
    enum: ['temp', 'permanent'],
    example: 'permanent',
  })
  @IsIn(['temp', 'permanent'], {
    message: 'type 必须是 temp 或 permanent',
  })
  type: 'temp' | 'permanent';
}

/**
 * 永久文件列表查询 DTO
 */
export class QueryFileDto {
  @ApiPropertyOptional({
    description: '页码（默认 1）',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: '每页条数（默认 10）',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;

  @ApiPropertyOptional({ description: '原始文件名（模糊搜索）' })
  @IsOptional()
  @IsString()
  originalName?: string;

  @ApiPropertyOptional({
    description: 'MIME 类型（精确匹配）',
    example: 'image/png',
  })
  @IsOptional()
  @IsString()
  mimeType?: string;
}

/**
 * 临时文件列表查询 DTO
 * includeExpired=true 时也返回已过期但未清理的临时文件
 */
export class QueryTempFileDto {
  @ApiPropertyOptional({
    description: '页码（默认 1）',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: '每页条数（默认 10）',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;

  @ApiPropertyOptional({ description: '原始文件名（模糊搜索）' })
  @IsOptional()
  @IsString()
  originalName?: string;

  @ApiPropertyOptional({
    description: 'MIME 类型（精确匹配）',
    example: 'image/png',
  })
  @IsOptional()
  @IsString()
  mimeType?: string;

  @ApiPropertyOptional({
    description: '是否包含已过期文件（默认 false）',
    example: false,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeExpired?: boolean;
}
