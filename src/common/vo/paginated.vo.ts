import { Type } from 'class-transformer';
import { ApiProperty, getSchemaPath } from '@nestjs/swagger';

export class PaginatedVo<T> {
  @ApiProperty({
    description: '当前页数据列表',
    // 动态引用泛型 T 的 Schema（关键！）
    isArray: true,
    example: [],
  })
  @Type(() => Object) // 占位，实际类型由工厂函数决定
  data: T[];

  @ApiProperty({
    example: 100,
    description: '总记录数',
  })
  total: number;

  @ApiProperty({
    example: 1,
    description: '当前页码',
  })
  page: number;

  @ApiProperty({
    example: 10,
    description: '每页条数（页面大小）',
  })
  pageSize: number;

  @ApiProperty({
    example: false,
    description: '是否有下一页',
  })
  hasNextPage: boolean;
}