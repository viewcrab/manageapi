import {
  Controller,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '@app/common/guards/jwt-auth.guard';
import { AdminGuard } from '@app/common/guards/admin.guard';
import { BlogService } from './blog.service';
import {
  QueryAdminArticlesDto,
  QueryAdminCommentsDto,
} from './blog.dto';

/**
 * 博客管理端接口：需要登录且为 ADMIN 角色（JwtAuthGuard + AdminGuard）。
 */
@ApiTags('博客-管理端')
@ApiBearerAuth()
@Controller('/api/blog/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BlogAdminController {
  constructor(private readonly blogService: BlogService) {}

  @Get('/articles')
  @ApiOperation({ summary: '全量文章列表（含草稿/已删）' })
  adminArticles(@Query() query: QueryAdminArticlesDto) {
    return this.blogService.adminArticles(query);
  }

  @Delete('/article/:id')
  @ApiOperation({ summary: '删除任意文章（软删）' })
  @ApiParam({ name: 'id', type: String })
  adminDeleteArticle(@Param('id') id: string) {
    return this.blogService.adminDeleteArticle(id);
  }

  @Get('/comments')
  @ApiOperation({ summary: '全量评论列表' })
  adminComments(@Query() query: QueryAdminCommentsDto) {
    return this.blogService.adminComments(query);
  }

  @Delete('/comment/:id')
  @ApiOperation({ summary: '删除任意评论（软删）' })
  @ApiParam({ name: 'id', type: String })
  adminDeleteComment(@Param('id') id: string) {
    return this.blogService.adminDeleteComment(id);
  }
}
