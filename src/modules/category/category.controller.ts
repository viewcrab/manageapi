// modules/category/category.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Param,
  ParseIntPipe,
  Put,
  Delete,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { ApiOperation, ApiParam, ApiBody } from '@nestjs/swagger';
import { Category } from 'src/entities/category.entity';
import { CreateCategoryDto } from './category.dto';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@Controller('/api/category')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get('/tree')
  @ApiOperation({ summary: '获取分类树' })
  async getTree() {
    return {
      code: 0,
      data: await this.categoryService.findTree(),
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  @RequirePermission('category:manage')
  @Post('/create')
  @ApiOperation({ summary: '创建分类' })
  @ApiBody({ type: CreateCategoryDto, description: '创建分类请求体' })
  async create(@Body() data: CreateCategoryDto) {
    return {
      code: 0,
      data: await this.categoryService.create(data as Category),
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  @RequirePermission('category:manage')
  @Put('/:id')
  @ApiOperation({ summary: '更新分类' })
  @ApiParam({ name: 'id', type: Number, description: '分类ID' })
  @ApiBody({ type: CreateCategoryDto, description: '更新分类请求体' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: CreateCategoryDto,
  ) {
    return {
      code: 0,
      data: await this.categoryService.update(id, data as Partial<Category>),
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  // ✅ 修复：使用 delete 方法（TypeORM 内置）
  @RequirePermission('category:manage')
  @Delete('/:id')
  @ApiOperation({ summary: '删除分类' })
  @ApiParam({ name: 'id', type: Number, description: '分类ID' })
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.categoryService.remove(id);
    return {
      code: 0,
      msg: '删除成功',
      timestamp: new Date().getTime(),
    };
  }
}