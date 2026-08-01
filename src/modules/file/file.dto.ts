import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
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
 * 批量生成访问地址 DTO
 * type=temp  → 2 小时临时地址（每条创建一个令牌）
 * type=permanent → 永久地址（无时限）
 */
export class BatchAccessDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'ids 不能为空' })
  @IsString({ each: true })
  ids: string[];

  @IsIn(['temp', 'permanent'], {
    message: 'type 必须是 temp 或 permanent',
  })
  type: 'temp' | 'permanent';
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
