import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class PaginatedVo<T> {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({
    description: '当前页数据列表',
    // 动态引用泛型 T 的 Schema（关键！）
    isArray: true,
    example: [],
  })
  @Type(() => Object) // 泛型无法直接反射，需在使用处指定
  list: T[];
}
