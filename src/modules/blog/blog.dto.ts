import {
  IsOptional,
  IsString,
  IsInt,
  IsIn,
  Min,
  Max,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ==================== 文章 ====================

export class CreateArticleDto {
  @ApiProperty({ example: '我的第一篇博客', description: '标题' })
  @IsString()
  @Length(1, 200)
  title: string;

  @ApiPropertyOptional({ example: '摘要', description: '摘要' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  summary?: string;

  @ApiProperty({ example: '# 正文 markdown', description: 'Markdown 正文' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: '所属专题 id（可空）' })
  @IsOptional()
  @IsString()
  topicId?: string;

  @ApiPropertyOptional({ description: '封面文件 id（file_record.id）' })
  @IsOptional()
  @IsString()
  coverFileId?: string;

  @ApiPropertyOptional({
    description: '封面永久免登录地址（perm-anon，生成后存储）',
  })
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({ example: 'draft', enum: ['draft', 'published'] })
  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: string;
}

export class UpdateArticleDto {
  @ApiPropertyOptional({ description: '标题' })
  @IsOptional()
  @IsString()
  @Length(1, 200)
  title?: string;

  @ApiPropertyOptional({ description: '摘要' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  summary?: string;

  @ApiPropertyOptional({ description: 'Markdown 正文' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: '所属专题 id（传空字符串可移出专题）' })
  @IsOptional()
  @IsString()
  topicId?: string;

  @ApiPropertyOptional({ description: '封面文件 id' })
  @IsOptional()
  @IsString()
  coverFileId?: string;

  @ApiPropertyOptional({ description: '封面永久免登录地址（perm-anon）' })
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({ example: 'published', enum: ['draft', 'published'] })
  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: string;
}

// ==================== 专题 ====================

export class CreateTopicDto {
  @ApiProperty({ example: '前端进阶', description: '专题名称' })
  @IsString()
  @Length(1, 100)
  name: string;

  @ApiProperty({ example: 'frontend', description: 'URL 友好标识（唯一）' })
  @IsString()
  @Length(1, 100)
  slug: string;

  @ApiPropertyOptional({ description: '专题描述' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @ApiPropertyOptional({ description: '封面文件 id' })
  @IsOptional()
  @IsString()
  coverFileId?: string;
}

export class UpdateTopicDto {
  @ApiPropertyOptional({ description: '专题名称' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  name?: string;

  @ApiPropertyOptional({ description: 'URL 标识' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  slug?: string;

  @ApiPropertyOptional({ description: '专题描述' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @ApiPropertyOptional({ description: '封面文件 id' })
  @IsOptional()
  @IsString()
  coverFileId?: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @IsInt()
  sort?: number;
}

// ==================== 评论 ====================

export class CreateCommentDto {
  @ApiProperty({ description: '文章 id' })
  @IsString()
  articleId: string;

  @ApiProperty({ description: '评论内容' })
  @IsString()
  @Length(1, 2000)
  content: string;
}

// ==================== 查询 ====================

export class QueryArticleDto {
  @ApiPropertyOptional({ description: '按专题过滤' })
  @IsOptional()
  @IsString()
  topicId?: string;

  @ApiPropertyOptional({ description: '按作者过滤' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: '关键词（title/summary 模糊）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ example: 'latest', enum: ['latest', 'hot'] })
  @IsOptional()
  @IsIn(['latest', 'hot'])
  order?: string = 'latest';

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;
}

export class QueryTopicDto {
  @ApiPropertyOptional({ description: '按作者过滤' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: '关键词（name 模糊搜索）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;
}

export class QueryCommentDto {
  @ApiProperty({ description: '文章 id' })
  @IsString()
  articleId: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}

export class QueryMyArticlesDto {
  @ApiPropertyOptional({ enum: ['draft', 'published', 'deleted'] })
  @IsOptional()
  @IsIn(['draft', 'published', 'deleted'])
  status?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;
}

export class QueryAdminArticlesDto {
  @ApiPropertyOptional({ description: '文章状态' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: '关键词' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;
}

export class QueryAdminCommentsDto {
  @ApiPropertyOptional({ description: '关键词（评论内容模糊）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '按文章过滤' })
  @IsOptional()
  @IsString()
  articleId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;
}

export class LikeStatesDto {
  @ApiPropertyOptional({ description: '需要判断点赞/收藏态的文章 id 数组' })
  @IsOptional()
  @IsString({ each: true })
  articleIds?: string[];

  @ApiPropertyOptional({ description: '需要判断点赞态的评论 id 数组' })
  @IsOptional()
  @IsString({ each: true })
  commentIds?: string[];
}
