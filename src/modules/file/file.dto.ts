import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 确认入库（手动转永久）DTO
 * 无论原 permanentIntent 是 Y 还是 N 都允许调用。
 */
export class ConfirmDto {
  @IsString()
  @IsNotEmpty({ message: 'tempId 不能为空' })
  tempId: string;
}

/**
 * 永久文件列表查询 DTO
 */
export class QueryFileDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;

  @IsOptional()
  @IsString()
  originalName?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;
}

/**
 * 临时文件列表查询 DTO
 * includeExpired=true 时也返回已过期但未清理的临时文件
 */
export class QueryTempFileDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 10;

  @IsOptional()
  @IsString()
  originalName?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeExpired?: boolean;
}
