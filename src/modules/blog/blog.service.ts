// modules/blog/blog.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { BlogArticle } from './entities/blog-article.entity';
import { getTimeInt } from '@app/utils';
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
  QueryAdminArticlesDto,
  QueryAdminCommentsDto,
  LikeStatesDto,
} from './blog.dto';
import { BlogRepository } from './blog.repository';

export interface AuthorInfo {
  id: string;
  userCode: string;
  name: string | null;
  nickname: string | null;
  avatar: string | null;
  displayName: string;
}

@Injectable()
export class BlogService {
  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 BlogRepository
    private readonly blogRepository: BlogRepository,
  ) {}

  /** 建表（幂等）——由仓储层执行 DDL */
  async ensureTables() {
    await this.blogRepository.ensureTables();
  }

  // ============================================================
  // 公共辅助（VO 装饰）
  // ============================================================

  private async getAuthor(userId: string): Promise<AuthorInfo | null> {
    const u = await this.blogRepository.findUserById(userId);
    if (!u) return null;
    return {
      id: u.id,
      userCode: u.userCode,
      name: u.name ?? null,
      nickname: u.nickname ?? null,
      avatar: u.avatar ?? null,
      displayName: u.name || u.nickname || u.userCode,
    };
  }

  private async getTopic(topicId: string) {
    const t = await this.blogRepository.findTopicById(topicId);
    if (!t || t.status === 'deleted') return null;
    return { id: t.id, userId: t.userId, name: t.name, slug: t.slug };
  }

  /** 批量附加作者信息，避免 N+1 */
  private async attachAuthors<T extends { userId: string }>(
    items: T[],
  ): Promise<(T & { author: AuthorInfo | null })[]> {
    if (!items.length) return [];
    const ids = [...new Set(items.map((i) => i.userId))];
    const users = await this.blogRepository.findUsersByIds(ids);
    const map = new Map(users.map((u) => [u.id, u]));
    return items.map((item) => {
      const u = map.get(item.userId);
      const author = u
        ? {
            id: u.id,
            userCode: u.userCode,
            name: u.name ?? null,
            nickname: u.nickname ?? null,
            avatar: u.avatar ?? null,
            displayName: u.name || u.nickname || u.userCode,
          }
        : null;
      return { ...item, author };
    });
  }

  /** 批量附加专题信息 */
  private async attachTopics<T extends { topicId?: string | null }>(
    items: T[],
  ): Promise<
    (T & { topic: { id: string; name: string; slug: string } | null })[]
  > {
    if (!items.length) return [];
    const ids = [
      ...new Set(items.map((i) => i.topicId).filter(Boolean)),
    ] as string[];
    const topics = await this.blogRepository.findTopicsByIds(ids);
    const map = new Map(topics.map((t) => [t.id, t]));
    return items.map((item) => {
      const t = item.topicId ? map.get(item.topicId) : undefined;
      return {
        ...item,
        topic:
          t && t.status !== 'deleted'
            ? { id: t.id, name: t.name, slug: t.slug }
            : null,
      };
    });
  }

  /** 批量给文章附加作者 + 专题 */
  private async decorateArticles<
    T extends { userId: string; topicId?: string | null },
  >(items: T[]) {
    return this.attachTopics(await this.attachAuthors(items));
  }

  /** 单篇文章视图对象（详情/编辑返回用） */
  private async toArticleVo(article: BlogArticle) {
    const [author, topic] = await Promise.all([
      this.getAuthor(article.userId),
      article.topicId ? this.getTopic(article.topicId) : null,
    ]);
    return { ...article, author, topic };
  }

  // ============================================================
  // 公开接口
  // ============================================================

  async recommend(query: QueryArticleDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.recommend(page, pageSize);
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async listArticles(query: QueryArticleDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.listArticles(query);
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async articleDetail(id: string) {
    const article = await this.blogRepository.findPublishedArticleById(id);
    if (!article) {
      throw new NotFoundException('文章不存在或未发布');
    }
    // 浏览量 +1（同时热度 +1）
    await this.blogRepository.incrementViewCount(id);
    article.viewCount += 1;
    article.hotScore += 1;
    return this.toArticleVo(article);
  }

  async listTopics(query: QueryTopicDto) {
    const { userId, keyword, page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.listTopics(
      userId,
      keyword,
      page,
      pageSize,
    );
    const countMap = await this.blogRepository.countArticlesByTopic(
      list.map((t) => t.id),
    );
    const topics = list.map((t) => ({
      ...t,
      articleCount: countMap.get(t.id) || 0,
    }));
    return {
      list: await this.attachAuthors(topics),
      total,
      page,
      pageSize,
    };
  }

  async topicDetail(id: string, query: QueryArticleDto) {
    const topic = await this.blogRepository.findPublishedTopicById(id);
    if (!topic) {
      throw new NotFoundException('专题不存在');
    }
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.listArticlesByTopic(
      id,
      page,
      pageSize,
    );
    const articleCount = total;
    const author = await this.getAuthor(topic.userId);
    return {
      ...topic,
      author,
      articleCount,
      articles: {
        list: await this.decorateArticles(list),
        total,
        page,
        pageSize,
      },
    };
  }

  async listComments(query: QueryCommentDto) {
    const { articleId, page = 1, pageSize = 20 } = query;
    const [list, total] = await this.blogRepository.listComments(
      articleId,
      page,
      pageSize,
    );
    return { list: await this.attachAuthors(list), total, page, pageSize };
  }

  // ============================================================
  // 需登录：文章
  // ============================================================

  async createArticle(userId: string, dto: CreateArticleDto) {
    const now = getTimeInt();
    const status = dto.status === 'published' ? 'published' : 'draft';
    const article = this.blogRepository.createArticle({
      userId,
      topicId: dto.topicId || null,
      title: dto.title,
      summary: dto.summary ?? null,
      content: dto.content,
      coverFileId: dto.coverFileId || null,
      coverUrl: dto.coverUrl || null,
      status,
      viewCount: 0,
      likeCount: 0,
      favoriteCount: 0,
      commentCount: 0,
      hotScore: 0,
      publishTime: status === 'published' ? now : null,
      createTime: now,
      updateTime: now,
    });
    const saved = await this.blogRepository.saveArticle(article);
    return this.toArticleVo(saved);
  }

  async updateArticle(userId: string, id: string, dto: UpdateArticleDto) {
    const article = await this.blogRepository.findArticleById(id);
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId)
      throw new ForbiddenException('只能编辑自己的文章');
    const now = getTimeInt();
    if (dto.title !== undefined) article.title = dto.title;
    if (dto.summary !== undefined) article.summary = dto.summary ?? null;
    if (dto.content !== undefined) article.content = dto.content;
    if (dto.topicId !== undefined) article.topicId = dto.topicId || null;
    if (dto.coverFileId !== undefined)
      article.coverFileId = dto.coverFileId || null;
    if (dto.coverUrl !== undefined) article.coverUrl = dto.coverUrl || null;
    if (dto.status) {
      article.status = dto.status;
      if (dto.status === 'published' && !article.publishTime) {
        article.publishTime = now;
      }
    }
    article.updateTime = now;
    const saved = await this.blogRepository.saveArticle(article);
    return this.toArticleVo(saved);
  }

  async deleteArticle(userId: string, id: string) {
    const article = await this.blogRepository.findArticleById(id);
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId)
      throw new ForbiddenException('只能删除自己的文章');
    article.status = 'deleted';
    article.updateTime = getTimeInt();
    return this.blogRepository.saveArticle(article);
  }

  /** 编辑页取自己的文章全文（含草稿） */
  async editorArticle(userId: string, id: string) {
    const article = await this.blogRepository.findArticleById(id);
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId)
      throw new ForbiddenException('只能查看自己的文章');
    return this.toArticleVo(article);
  }

  // ============================================================
  // 需登录：专题
  // ============================================================

  async createTopic(userId: string, dto: CreateTopicDto) {
    const dup = await this.blogRepository.findTopicBySlug(dto.slug);
    if (dup && dup.status !== 'deleted') {
      throw new BadRequestException('专题标识已存在');
    }
    const now = getTimeInt();
    const topic = this.blogRepository.createTopic({
      userId,
      name: dto.name,
      slug: dto.slug,
      description: dto.description ?? null,
      coverFileId: dto.coverFileId || null,
      sort: 0,
      status: 'published',
      createTime: now,
      updateTime: now,
    });
    return this.blogRepository.saveTopic(topic);
  }

  async updateTopic(userId: string, id: string, dto: UpdateTopicDto) {
    const topic = await this.blogRepository.findTopicById(id);
    if (!topic) throw new NotFoundException('专题不存在');
    if (topic.userId !== userId)
      throw new ForbiddenException('只能编辑自己的专题');
    if (dto.slug && dto.slug !== topic.slug) {
      const dup = await this.blogRepository.findTopicBySlug(dto.slug);
      if (dup && dup.id !== id && dup.status !== 'deleted') {
        throw new BadRequestException('专题标识已存在');
      }
    }
    if (dto.name !== undefined) topic.name = dto.name;
    if (dto.slug !== undefined) topic.slug = dto.slug;
    if (dto.description !== undefined)
      topic.description = dto.description ?? null;
    if (dto.coverFileId !== undefined)
      topic.coverFileId = dto.coverFileId || null;
    if (dto.sort !== undefined) topic.sort = dto.sort;
    topic.updateTime = getTimeInt();
    return this.blogRepository.saveTopic(topic);
  }

  async deleteTopic(userId: string, id: string) {
    const topic = await this.blogRepository.findTopicById(id);
    if (!topic) throw new NotFoundException('专题不存在');
    if (topic.userId !== userId)
      throw new ForbiddenException('只能删除自己的专题');
    await this.blogRepository.softDeleteTopicWithArticles(id);
    return { id, status: 'deleted' };
  }

  // ============================================================
  // 需登录：互动
  // ============================================================

  async toggleLikeArticle(userId: string, articleId: string) {
    const article = await this.blogRepository.findArticleById(articleId);
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在');
    }
    return this.blogRepository.toggleArticleLike(userId, articleId);
  }

  async toggleFavorite(userId: string, articleId: string) {
    const article = await this.blogRepository.findArticleById(articleId);
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在');
    }
    return this.blogRepository.toggleFavorite(userId, articleId);
  }

  async createComment(userId: string, dto: CreateCommentDto) {
    const article = await this.blogRepository.findArticleById(dto.articleId);
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在或未发布');
    }
    const { saved, articleCommentCount } =
      await this.blogRepository.createCommentTx(userId, dto);
    const author = await this.getAuthor(userId);
    return { comment: { ...saved, author }, articleCommentCount };
  }

  async toggleLikeComment(userId: string, commentId: string) {
    const comment = await this.blogRepository.findCommentById(commentId);
    if (!comment || comment.status !== 'normal') {
      throw new NotFoundException('评论不存在');
    }
    return this.blogRepository.toggleCommentLike(userId, commentId);
  }

  // ============================================================
  // 需登录：个人中心
  // ============================================================

  async myArticles(userId: string, query: QueryMyArticlesDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.myArticles(userId, query);
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async myFavorites(userId: string, query: QueryMyArticlesDto) {
    const { page = 1, pageSize = 10 } = query;
    const [favs, total] = await this.blogRepository.findFavoritesByUser(
      userId,
      page,
      pageSize,
    );
    const articleIds = favs.map((f) => f.articleId);
    const articles = await this.blogRepository.findArticlesByIds(articleIds);
    const favMap = new Map(favs.map((f) => [f.articleId, f.createTime]));
    const items = articles
      .filter((a) => a.status === 'published')
      .map((a) => ({ ...a, favoritedAt: favMap.get(a.id) }));
    const decorated = await this.decorateArticles(items);
    // 保持收藏时间倒序（article 无序返回，按 favMap 排序）
    decorated.sort((x, y) => (y.favoritedAt || 0) - (x.favoritedAt || 0));
    return { list: decorated, total, page, pageSize };
  }

  async myTopics(userId: string) {
    const topics = await this.blogRepository.findTopicsByUserId(userId);
    const visible = topics.filter((t) => t.status !== 'deleted');
    const countMap = await this.blogRepository.countArticlesByTopic(
      visible.map((t) => t.id),
    );
    const list = visible.map((t) => ({
      ...t,
      articleCount: countMap.get(t.id) || 0,
    }));
    return { list };
  }

  async likeStates(userId: string, dto: LikeStatesDto) {
    const articleIds = dto.articleIds || [];
    const commentIds = dto.commentIds || [];
    const [likedArticles, likedComments, favoritedArticles] = await Promise.all(
      [
        this.blogRepository.findLikesByTargets(userId, 'article', articleIds),
        this.blogRepository.findLikesByTargets(userId, 'comment', commentIds),
        this.blogRepository.findFavoritesByArticleIds(userId, articleIds),
      ],
    );
    return {
      likedArticles: likedArticles.map((l) => l.targetId),
      likedComments: likedComments.map((l) => l.targetId),
      favoritedArticles: favoritedArticles.map((f) => f.articleId),
    };
  }

  // ============================================================
  // 管理端
  // ============================================================

  async adminArticles(query: QueryAdminArticlesDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.adminArticles(query);
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async adminDeleteArticle(id: string) {
    const article = await this.blogRepository.findArticleById(id);
    if (!article) throw new NotFoundException('文章不存在');
    article.status = 'deleted';
    article.updateTime = getTimeInt();
    return this.blogRepository.saveArticle(article);
  }

  async adminComments(query: QueryAdminCommentsDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.blogRepository.adminComments(query);
    // 附加作者 + 文章标题
    const withAuthor = await this.attachAuthors(list);
    const articleIds = [
      ...new Set(withAuthor.map((c) => c.articleId).filter(Boolean)),
    ];
    const articles = await this.blogRepository.findArticlesByIds(articleIds);
    const artMap = new Map(articles.map((a) => [a.id, a]));
    const result = withAuthor.map((c) => ({
      ...c,
      articleTitle: artMap.get(c.articleId)?.title || null,
    }));
    return { list: result, total, page, pageSize };
  }

  async adminDeleteComment(id: string) {
    const comment = await this.blogRepository.findCommentById(id);
    if (!comment) throw new NotFoundException('评论不存在');
    comment.status = 'deleted';
    comment.updateTime = getTimeInt();
    return this.blogRepository.saveComment(comment);
  }
}
