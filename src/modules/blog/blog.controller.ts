import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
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
import { JwtAuthGuard } from '@app/common/guards/jwt-auth.guard';
import { Public } from '@app/common/decorators/public.decorator';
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
 * class 级 JwtAuthGuard + @Public()：公开路由跳过认证（不注入 req.user），
 * 其余路由要求登录（req.user.id 可用）。
 */
@ApiTags('博客')
@ApiBearerAuth()
@Controller('/api/blog')
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  // ==================== 公开 ====================

  @Public()
  @Get('/article/recommend')
  @ApiOperation({ summary: '首页热门推荐（热度算法：view + like*3 + comment*5）' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  recommend(@Query() query: QueryArticleDto) {
    return this.blogService.recommend(query);
  }

  @Public()
  @Get('/article/list')
  @ApiOperation({ summary: '文章列表（仅已发布；可按专题/作者/关键词，latest|hot）' })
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
  createArticle(@Req() req: ReqContext, @Body() dto: CreateArticleDto) {
    return this.blogService.createArticle(req.user.id, dto);
  }

  @Put('/article/update/:id')
  @ApiOperation({ summary: '更新文章（仅作者）' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateArticleDto })
  updateArticle(
    @Req() req: ReqContext,
    @Param('id') id: string,
    @Body() dto: UpdateArticleDto,
  ) {
    return this.blogService.updateArticle(req.user.id, id, dto);
  }

  @Post('/article/delete/:id')
  @ApiOperation({ summary: '删除文章（软删，仅作者）' })
  @ApiParam({ name: 'id', type: String })
  deleteArticle(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.deleteArticle(req.user.id, id);
  }

  @Get('/my/article/:id')
  @ApiOperation({ summary: '编辑页取自己的文章全文（含草稿，仅作者）' })
  @ApiParam({ name: 'id', type: String })
  editorArticle(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.editorArticle(req.user.id, id);
  }

  // ==================== 需登录：专题 ====================

  @Post('/topic/create')
  @ApiOperation({ summary: '创建专题' })
  @ApiBody({ type: CreateTopicDto })
  createTopic(@Req() req: ReqContext, @Body() dto: CreateTopicDto) {
    return this.blogService.createTopic(req.user.id, dto);
  }

  @Put('/topic/update/:id')
  @ApiOperation({ summary: '更新专题（仅作者）' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateTopicDto })
  updateTopic(
    @Req() req: ReqContext,
    @Param('id') id: string,
    @Body() dto: UpdateTopicDto,
  ) {
    return this.blogService.updateTopic(req.user.id, id, dto);
  }

  @Post('/topic/delete/:id')
  @ApiOperation({ summary: '删除专题（软删，同时将文章移出系列）' })
  @ApiParam({ name: 'id', type: String })
  deleteTopic(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.deleteTopic(req.user.id, id);
  }

  // ==================== 需登录：互动 ====================

  @Post('/article/like/:id')
  @ApiOperation({ summary: '点赞/取消点赞文章' })
  @ApiParam({ name: 'id', type: String })
  toggleLikeArticle(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.toggleLikeArticle(req.user.id, id);
  }

  @Post('/article/favorite/:id')
  @ApiOperation({ summary: '收藏/取消收藏文章' })
  @ApiParam({ name: 'id', type: String })
  toggleFavorite(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.toggleFavorite(req.user.id, id);
  }

  @Post('/comment/create')
  @ApiOperation({ summary: '发表评论' })
  @ApiBody({ type: CreateCommentDto })
  createComment(@Req() req: ReqContext, @Body() dto: CreateCommentDto) {
    return this.blogService.createComment(req.user.id, dto);
  }

  @Post('/comment/like/:id')
  @ApiOperation({ summary: '点赞/取消点赞评论' })
  @ApiParam({ name: 'id', type: String })
  toggleLikeComment(@Req() req: ReqContext, @Param('id') id: string) {
    return this.blogService.toggleLikeComment(req.user.id, id);
  }

  // ==================== 需登录：个人中心 ====================

  @Get('/my/articles')
  @ApiOperation({ summary: '我的文章（含草稿）' })
  myArticles(@Req() req: ReqContext, @Query() query: QueryMyArticlesDto) {
    return this.blogService.myArticles(req.user.id, query);
  }

  @Get('/my/favorites')
  @ApiOperation({ summary: '我收藏的文章' })
  myFavorites(@Req() req: ReqContext, @Query() query: QueryMyArticlesDto) {
    return this.blogService.myFavorites(req.user.id, query);
  }

  @Get('/my/topics')
  @ApiOperation({ summary: '我的专题' })
  myTopics(@Req() req: ReqContext) {
    return this.blogService.myTopics(req.user.id);
  }

  @Post('/me/like-states')
  @ApiOperation({ summary: '批量查询我的点赞/收藏态（详情页用）' })
  @ApiBody({ type: LikeStatesDto })
  likeStates(@Req() req: ReqContext, @Body() dto: LikeStatesDto) {
    return this.blogService.likeStates(req.user.id, dto);
  }
}
