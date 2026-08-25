import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { Public } from '@app/common/decorators/public.decorator';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import { BlogService } from './blog.service';
import {
  CreateArticleDto,
  UpdateArticleDto,
  CreateTopicDto,
  UpdateTopicDto,
  CreateCommentDto,
  QueryArticleDto,
  QueryTopicDto,
  QueryCommentDto,
  QueryMyArticlesDto,
  LikeStatesDto,
} from './blog.dto';

/**
 * 博客公开 + 登录接口。
 * 全局 JwtAuthGuard + @Public()：公开路由跳过认证（不注入 req.user），
 * 其余路由要求登录（req.user.id 可用）。
 */
@ApiTags('博客')
@ApiBearerAuth()
@Controller('/api/blog')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  // ==================== 公开 ====================

  @Public()
  @Get('/article/recommend')
  @ApiOperation({
    summary: '首页热门推荐（热度算法：view + like*3 + comment*5）',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  recommend(@Query() query: QueryArticleDto) {
    return this.blogService.recommend(query);
  }

  @Public()
  @Get('/article/list')
  @ApiOperation({
    summary: '文章列表（仅已发布；可按专题/作者/关键词，latest|hot）',
  })
  listArticles(@Query() query: QueryArticleDto) {
    return this.blogService.listArticles(query);
  }

  @Public()
  @Get('/article/detail/:id')
  @ApiOperation({ summary: '文章详情（浏览量+1）' })
  @ApiParam({ name: 'id', type: String })
  articleDetail(@Param('id') id: string) {
    return this.blogService.articleDetail(id);
  }

  @Public()
  @Get('/topic/list')
  @ApiOperation({ summary: '专题列表（可按作者）' })
  listTopics(@Query() query: QueryTopicDto) {
    return this.blogService.listTopics(query);
  }

  @Public()
  @Get('/topic/detail/:id')
  @ApiOperation({ summary: '专题详情 + 系列文章（分页）' })
  @ApiParam({ name: 'id', type: String })
  topicDetail(@Param('id') id: string, @Query() query: QueryArticleDto) {
    return this.blogService.topicDetail(id, query);
  }

  @Public()
  @Get('/comment/list')
  @ApiOperation({ summary: '文章评论列表（时间正序）' })
  listComments(@Query() query: QueryCommentDto) {
    return this.blogService.listComments(query);
  }

  // ==================== 需登录：文章 ====================

  @Post('/article/create')
  @ApiOperation({ summary: '创建文章（默认草稿；status=published 直接发布）' })
  @ApiBody({ type: CreateArticleDto })
  createArticle(
    @Body() dto: CreateArticleDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.createArticle(userId, dto);
  }

  @Put('/article/update/:id')
  @ApiOperation({ summary: '更新文章（仅作者）' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateArticleDto })
  updateArticle(
    @Param('id') id: string,
    @Body() dto: UpdateArticleDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.updateArticle(userId, id, dto);
  }

  @Post('/article/delete/:id')
  @ApiOperation({ summary: '删除文章（软删，仅作者）' })
  @ApiParam({ name: 'id', type: String })
  deleteArticle(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.deleteArticle(userId, id);
  }

  @Get('/my/article/:id')
  @ApiOperation({ summary: '编辑页取自己的文章全文（含草稿，仅作者）' })
  @ApiParam({ name: 'id', type: String })
  editorArticle(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.editorArticle(userId, id);
  }

  // ==================== 需登录：专题 ====================

  @Post('/topic/create')
  @ApiOperation({ summary: '创建专题' })
  @ApiBody({ type: CreateTopicDto })
  createTopic(@Body() dto: CreateTopicDto, @CurrentUserId() userId: string) {
    return this.blogService.createTopic(userId, dto);
  }

  @Put('/topic/update/:id')
  @ApiOperation({ summary: '更新专题（仅作者）' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateTopicDto })
  updateTopic(
    @Param('id') id: string,
    @Body() dto: UpdateTopicDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.updateTopic(userId, id, dto);
  }

  @Post('/topic/delete/:id')
  @ApiOperation({ summary: '删除专题（软删，同时将文章移出系列）' })
  @ApiParam({ name: 'id', type: String })
  deleteTopic(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.deleteTopic(userId, id);
  }

  // ==================== 需登录：互动 ====================

  @Post('/article/like/:id')
  @ApiOperation({ summary: '点赞/取消点赞文章' })
  @ApiParam({ name: 'id', type: String })
  toggleLikeArticle(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.toggleLikeArticle(userId, id);
  }

  @Post('/article/favorite/:id')
  @ApiOperation({ summary: '收藏/取消收藏文章' })
  @ApiParam({ name: 'id', type: String })
  toggleFavorite(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.toggleFavorite(userId, id);
  }

  @Post('/comment/create')
  @ApiOperation({ summary: '发表评论' })
  @ApiBody({ type: CreateCommentDto })
  createComment(
    @Body() dto: CreateCommentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.createComment(userId, dto);
  }

  @Post('/comment/like/:id')
  @ApiOperation({ summary: '点赞/取消点赞评论' })
  @ApiParam({ name: 'id', type: String })
  toggleLikeComment(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.blogService.toggleLikeComment(userId, id);
  }

  // ==================== 需登录：个人中心 ====================

  @Get('/my/articles')
  @ApiOperation({ summary: '我的文章（含草稿）' })
  myArticles(
    @Query() query: QueryMyArticlesDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.myArticles(userId, query);
  }

  @Get('/my/favorites')
  @ApiOperation({ summary: '我收藏的文章' })
  myFavorites(
    @Query() query: QueryMyArticlesDto,
    @CurrentUserId() userId: string,
  ) {
    return this.blogService.myFavorites(userId, query);
  }

  @Get('/my/topics')
  @ApiOperation({ summary: '我的专题' })
  myTopics(@CurrentUserId() userId: string) {
    return this.blogService.myTopics(userId);
  }

  @Post('/me/like-states')
  @ApiOperation({ summary: '批量查询我的点赞/收藏态（详情页用）' })
  @ApiBody({ type: LikeStatesDto })
  likeStates(@Body() dto: LikeStatesDto, @CurrentUserId() userId: string) {
    return this.blogService.likeStates(userId, dto);
  }
}
