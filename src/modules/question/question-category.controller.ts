import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QuestionCategoryService } from './question-category.service';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('试题分类')
@UseGuards(AuthGuard('jwt'))
@Controller('api/question-categories')
@ApiBearerAuth()
export class QuestionCategoryController {
  constructor(private readonly categoryService: QuestionCategoryService) {}

  @Post()
  @ApiOperation({ summary: '创建分类' })
  async create(
    @Body()
    data: {
      name: string;
      description?: string;
      parentId?: string;
      sort?: number;
    },
    @Request() req,
  ) {
    const result = await this.categoryService.create(data, req.user.userId);
    return { code: 200, data: result };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新分类' })
  async update(
    @Param('id') id: string,
    @Body()
    data: {
      name?: string;
      description?: string;
      sort?: number;
      parentId?: string;
    },
  ) {
    const result = await this.categoryService.update(id, data);
    return { code: 200, data: result };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除分类' })
  async delete(@Param('id') id: string) {
    await this.categoryService.delete(id);
    return { code: 200, message: '删除成功' };
  }

  @Get('tree')
  @ApiOperation({ summary: '获取分类树' })
  async getTree() {
    const data = await this.categoryService.getTree();
    return { code: 200, data };
  }

  @Get('list')
  @ApiOperation({ summary: '获取分类列表（扁平化）' })
  async getList() {
    const data = await this.categoryService.getList();
    return { code: 200, data };
  }

  @Get(':id')
  @ApiOperation({ summary: '获取分类详情' })
  async getById(@Param('id') id: string) {
    const data = await this.categoryService.getById(id);
    return { code: 200, data };
  }
}
