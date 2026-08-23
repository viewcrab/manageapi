import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { BlogTopic } from './entities/blog-topic.entity';
import { BlogArticle } from './entities/blog-article.entity';
import { BlogComment } from './entities/blog-comment.entity';
import { BlogLike } from './entities/blog-like.entity';
import { BlogFavorite } from './entities/blog-favorite.entity';
import { User } from '@app/entities/user.entity';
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

export interface AuthorInfo {
  id: string;
  userCode: string;
  name: string | null;
  nickname: string | null;
  avatar: string | null;
  displayName: string;
}

/** 列表接口的列投影（排除 content，避免把大段 Markdown 下发到列表） */
const ARTICLE_LIST_SELECT = [
  'article.id',
  'article.userId',
  'article.topicId',
  'article.title',
  'article.summary',
  'article.coverFileId',
  'article.status',
  'article.viewCount',
  'article.likeCount',
  'article.favoriteCount',
  'article.commentCount',
  'article.hotScore',
  'article.publishTime',
  'article.createTime',
  'article.updateTime',
];

@Injectable()
export class BlogService {
  private readonly logger = new Logger(BlogService.name);

  constructor(
    @InjectRepository(BlogTopic)
    private readonly topicRepo: Repository<BlogTopic>,
    @InjectRepository(BlogArticle)
    private readonly articleRepo: Repository<BlogArticle>,
    @InjectRepository(BlogComment)
    private readonly commentRepo: Repository<BlogComment>,
    @InjectRepository(BlogLike)
    private readonly likeRepo: Repository<BlogLike>,
    @InjectRepository(BlogFavorite)
    private readonly favoriteRepo: Repository<BlogFavorite>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  // ============================================================
  // 建表（幂等，不依赖 synchronize）
  // ============================================================
  async ensureTables() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`blog_topic\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`user_id\` VARCHAR(255) NOT NULL,
        \`name\` VARCHAR(100) NOT NULL,
        \`slug\` VARCHAR(100) NOT NULL,
        \`description\` VARCHAR(500) NULL,
        \`cover_file_id\` VARCHAR(16) NULL,
        \`sort\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(10) NOT NULL DEFAULT 'published',
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_topic_slug\` (\`slug\`),
        KEY \`idx_topic_user\` (\`user_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`blog_article\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`user_id\` VARCHAR(255) NOT NULL,
        \`topic_id\` VARCHAR(16) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`summary\` VARCHAR(500) NULL,
        \`content\` MEDIUMTEXT NOT NULL,
        \`cover_file_id\` VARCHAR(16) NULL,
        \`status\` VARCHAR(10) NOT NULL DEFAULT 'draft',
        \`view_count\` INT NOT NULL DEFAULT 0,
        \`like_count\` INT NOT NULL DEFAULT 0,
        \`favorite_count\` INT NOT NULL DEFAULT 0,
        \`comment_count\` INT NOT NULL DEFAULT 0,
        \`hot_score\` INT NOT NULL DEFAULT 0,
        \`publish_time\` INT UNSIGNED NULL,
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        KEY \`idx_article_user\` (\`user_id\`),
        KEY \`idx_article_topic\` (\`topic_id\`),
        KEY \`idx_article_publish\` (\`status\`,\`publish_time\`),
        KEY \`idx_article_hot\` (\`status\`,\`hot_score\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`blog_comment\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`article_id\` VARCHAR(16) NOT NULL,
        \`user_id\` VARCHAR(255) NOT NULL,
        \`content\` TEXT NOT NULL,
        \`like_count\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(10) NOT NULL DEFAULT 'normal',
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        KEY \`idx_comment_article\` (\`article_id\`),
        KEY \`idx_comment_user\` (\`user_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`blog_like\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`user_id\` VARCHAR(255) NOT NULL,
        \`target_type\` VARCHAR(10) NOT NULL,
        \`target_id\` VARCHAR(16) NOT NULL,
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_like_user_target\` (\`user_id\`,\`target_type\`,\`target_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`blog_favorite\` (
        \`id\` VARCHAR(16) NOT NULL,
        \`user_id\` VARCHAR(255) NOT NULL,
        \`article_id\` VARCHAR(16) NOT NULL,
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_fav_user_article\` (\`user_id\`,\`article_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    this.logger.log('Ensured blog tables (blog_topic/blog_article/blog_comment/blog_like/blog_favorite)');
  }

  // ============================================================
  // 公共辅助
  // ============================================================

  private async getAuthor(userId: string): Promise<AuthorInfo | null> {
    const u = await this.userRepo.findOneBy({ id: userId });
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
    const t = await this.topicRepo.findOneBy({ id: topicId });
    if (!t || t.status === 'deleted') return null;
    return { id: t.id, userId: t.userId, name: t.name, slug: t.slug };
  }

  /** 批量附加作者信息，避免 N+1 */
  private async attachAuthors<T extends { userId: string }>(
    items: T[],
  ): Promise<(T & { author: AuthorInfo | null })[]> {
    if (!items.length) return [];
    const ids = [...new Set(items.map((i) => i.userId))];
    const users = await this.userRepo.find({ where: { id: In(ids) } });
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
  ): Promise<(T & { topic: { id: string; name: string; slug: string } | null })[]> {
    if (!items.length) return [];
    const ids = [...new Set(items.map((i) => i.topicId).filter(Boolean))] as string[];
    const topics = ids.length
      ? await this.topicRepo.find({ where: { id: In(ids) } })
      : [];
    const map = new Map(topics.map((t) => [t.id, t]));
    return items.map((item) => {
      const t = item.topicId ? map.get(item.topicId) : undefined;
      return {
        ...item,
        topic: t && t.status !== 'deleted'
          ? { id: t.id, name: t.name, slug: t.slug }
          : null,
      };
    });
  }

  /** 批量给文章附加作者 + 专题 */
  private async decorateArticles<T extends { userId: string; topicId?: string | null }>(
    items: T[],
  ) {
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

  /** 批量统计专题文章数 */
  private async countArticlesByTopic(
    topicIds: string[],
  ): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (!topicIds.length) return map;
    const rows: { topicId: string; cnt: string }[] = await this.articleRepo
      .createQueryBuilder('a')
      .select('a.topicId', 'topicId')
      .addSelect('COUNT(*)', 'cnt')
      .where('a.topicId IN (:...topicIds)', { topicIds })
      .andWhere("a.status = 'published'")
      .groupBy('a.topicId')
      .getRawMany();
    for (const row of rows) {
      map.set(row.topicId, Number(row.cnt) || 0);
    }
    return map;
  }

  // ============================================================
  // 公开接口
  // ============================================================

  async recommend(query: QueryArticleDto) {
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where("article.status = 'published'")
      .orderBy('article.hotScore', 'DESC')
      .addOrderBy('article.publishTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async listArticles(query: QueryArticleDto) {
    const { topicId, userId, keyword, order = 'latest', page = 1, pageSize = 10 } = query;
    const qb = this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where("article.status = 'published'");
    if (topicId) qb.andWhere('article.topicId = :topicId', { topicId });
    if (userId) qb.andWhere('article.userId = :userId', { userId });
    if (keyword) {
      qb.andWhere('(article.title LIKE :kw OR article.summary LIKE :kw)', {
        kw: `%${keyword}%`,
      });
    }
    if (order === 'hot') {
      qb.orderBy('article.hotScore', 'DESC').addOrderBy('article.publishTime', 'DESC');
    } else {
      qb.orderBy('article.publishTime', 'DESC').addOrderBy('article.createTime', 'DESC');
    }
    qb.skip((page - 1) * pageSize).take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async articleDetail(id: string) {
    const article = await this.articleRepo.findOne({
      where: { id, status: 'published' },
    });
    if (!article) {
      throw new NotFoundException('文章不存在或未发布');
    }
    // 浏览量 +1（同时热度 +1）
    await this.articleRepo
      .createQueryBuilder()
      .update(BlogArticle)
      .set({ viewCount: () => 'view_count + 1', hotScore: () => 'hot_score + 1' })
      .where('id = :id', { id })
      .execute();
    article.viewCount += 1;
    article.hotScore += 1;
    return this.toArticleVo(article);
  }

  async listTopics(query: QueryTopicDto) {
    const { userId, page = 1, pageSize = 10 } = query;
    const qb = this.topicRepo
      .createQueryBuilder('topic')
      .where("topic.status = 'published'");
    if (userId) qb.andWhere('topic.userId = :userId', { userId });
    qb.orderBy('topic.sort', 'ASC')
      .addOrderBy('topic.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    const countMap = await this.countArticlesByTopic(list.map((t) => t.id));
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
    const topic = await this.topicRepo.findOne({
      where: { id, status: 'published' },
    });
    if (!topic) {
      throw new NotFoundException('专题不存在');
    }
    const { page = 1, pageSize = 10 } = query;
    const [list, total] = await this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where('article.topicId = :topicId', { topicId: id })
      .andWhere("article.status = 'published'")
      .orderBy('article.publishTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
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
    const [list, total] = await this.commentRepo
      .createQueryBuilder('comment')
      .where('comment.articleId = :articleId', { articleId })
      .andWhere("comment.status = 'normal'")
      .orderBy('comment.createTime', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list: await this.attachAuthors(list), total, page, pageSize };
  }

  // ============================================================
  // 需登录：文章
  // ============================================================

  async createArticle(userId: string, dto: CreateArticleDto) {
    const now = getTimeInt();
    const status = dto.status === 'published' ? 'published' : 'draft';
    const article = this.articleRepo.create({
      userId,
      topicId: dto.topicId || null,
      title: dto.title,
      summary: dto.summary ?? null,
      content: dto.content,
      coverFileId: dto.coverFileId || null,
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
    const saved = await this.articleRepo.save(article);
    return this.toArticleVo(saved);
  }

  async updateArticle(userId: string, id: string, dto: UpdateArticleDto) {
    const article = await this.articleRepo.findOneBy({ id });
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId) throw new ForbiddenException('只能编辑自己的文章');
    const now = getTimeInt();
    if (dto.title !== undefined) article.title = dto.title;
    if (dto.summary !== undefined) article.summary = dto.summary ?? null;
    if (dto.content !== undefined) article.content = dto.content;
    if (dto.topicId !== undefined) article.topicId = dto.topicId || null;
    if (dto.coverFileId !== undefined) article.coverFileId = dto.coverFileId || null;
    if (dto.status) {
      article.status = dto.status;
      if (dto.status === 'published' && !article.publishTime) {
        article.publishTime = now;
      }
    }
    article.updateTime = now;
    const saved = await this.articleRepo.save(article);
    return this.toArticleVo(saved);
  }

  async deleteArticle(userId: string, id: string) {
    const article = await this.articleRepo.findOneBy({ id });
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId) throw new ForbiddenException('只能删除自己的文章');
    article.status = 'deleted';
    article.updateTime = getTimeInt();
    return this.articleRepo.save(article);
  }

  /** 编辑页取自己的文章全文（含草稿） */
  async editorArticle(userId: string, id: string) {
    const article = await this.articleRepo.findOneBy({ id });
    if (!article) throw new NotFoundException('文章不存在');
    if (article.userId !== userId) throw new ForbiddenException('只能查看自己的文章');
    return this.toArticleVo(article);
  }

  // ============================================================
  // 需登录：专题
  // ============================================================

  async createTopic(userId: string, dto: CreateTopicDto) {
    const dup = await this.topicRepo.findOneBy({ slug: dto.slug });
    if (dup && dup.status !== 'deleted') {
      throw new BadRequestException('专题标识已存在');
    }
    const now = getTimeInt();
    const topic = this.topicRepo.create({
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
    return this.topicRepo.save(topic);
  }

  async updateTopic(userId: string, id: string, dto: UpdateTopicDto) {
    const topic = await this.topicRepo.findOneBy({ id });
    if (!topic) throw new NotFoundException('专题不存在');
    if (topic.userId !== userId) throw new ForbiddenException('只能编辑自己的专题');
    if (dto.slug && dto.slug !== topic.slug) {
      const dup = await this.topicRepo.findOneBy({ slug: dto.slug });
      if (dup && dup.id !== id && dup.status !== 'deleted') {
        throw new BadRequestException('专题标识已存在');
      }
    }
    if (dto.name !== undefined) topic.name = dto.name;
    if (dto.slug !== undefined) topic.slug = dto.slug;
    if (dto.description !== undefined) topic.description = dto.description ?? null;
    if (dto.coverFileId !== undefined) topic.coverFileId = dto.coverFileId || null;
    if (dto.sort !== undefined) topic.sort = dto.sort;
    topic.updateTime = getTimeInt();
    return this.topicRepo.save(topic);
  }

  async deleteTopic(userId: string, id: string) {
    const topic = await this.topicRepo.findOneBy({ id });
    if (!topic) throw new NotFoundException('专题不存在');
    if (topic.userId !== userId) throw new ForbiddenException('只能删除自己的专题');
    await this.dataSource.transaction(async (em) => {
      await em.update(
        BlogTopic,
        { id },
        { status: 'deleted', updateTime: getTimeInt() },
      );
      // 将该专题下文章移出系列
      await em.update(BlogArticle, { topicId: id }, { topicId: null });
    });
    return { id, status: 'deleted' };
  }

  // ============================================================
  // 需登录：互动
  // ============================================================

  async toggleLikeArticle(userId: string, articleId: string) {
    const article = await this.articleRepo.findOneBy({ id: articleId });
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在');
    }
    const existing = await this.likeRepo.findOne({
      where: { userId, targetType: 'article', targetId: articleId },
    });
    let liked = false;
    let likeCount = 0;
    await this.dataSource.transaction(async (em) => {
      const now = getTimeInt();
      if (existing) {
        await em.delete(BlogLike, existing.id);
        await em.update(
          BlogArticle,
          { id: articleId },
          { likeCount: () => 'like_count - 1', updateTime: now },
        );
        liked = false;
      } else {
        const like = em.create(BlogLike, {
          userId,
          targetType: 'article',
          targetId: articleId,
          createTime: now,
        });
        await em.save(like);
        await em.update(
          BlogArticle,
          { id: articleId },
          { likeCount: () => 'like_count + 1', updateTime: now },
        );
        liked = true;
      }
      const a = (await em.findOne(BlogArticle, { where: { id: articleId } }))!;
      likeCount = a.likeCount;
      await em.update(BlogArticle, { id: articleId }, {
        hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
      });
    });
    return { liked, likeCount };
  }

  async toggleFavorite(userId: string, articleId: string) {
    const article = await this.articleRepo.findOneBy({ id: articleId });
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在');
    }
    const existing = await this.favoriteRepo.findOne({
      where: { userId, articleId },
    });
    let favorited = false;
    let favoriteCount = 0;
    await this.dataSource.transaction(async (em) => {
      const now = getTimeInt();
      if (existing) {
        await em.delete(BlogFavorite, existing.id);
        await em.update(
          BlogArticle,
          { id: articleId },
          { favoriteCount: () => 'favorite_count - 1', updateTime: now },
        );
        favorited = false;
      } else {
        const fav = em.create(BlogFavorite, {
          userId,
          articleId,
          createTime: now,
        });
        await em.save(fav);
        await em.update(
          BlogArticle,
          { id: articleId },
          { favoriteCount: () => 'favorite_count + 1', updateTime: now },
        );
        favorited = true;
      }
      const a = (await em.findOne(BlogArticle, { where: { id: articleId } }))!;
      favoriteCount = a.favoriteCount;
      await em.update(BlogArticle, { id: articleId }, {
        hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
      });
    });
    return { favorited, favoriteCount };
  }

  async createComment(userId: string, dto: CreateCommentDto) {
    const article = await this.articleRepo.findOneBy({ id: dto.articleId });
    if (!article || article.status !== 'published') {
      throw new NotFoundException('文章不存在或未发布');
    }
    let saved: BlogComment | null = null;
    let articleCommentCount = 0;
    await this.dataSource.transaction(async (em) => {
      const now = getTimeInt();
      const comment = em.create(BlogComment, {
        articleId: dto.articleId,
        userId,
        content: dto.content,
        likeCount: 0,
        status: 'normal',
        createTime: now,
        updateTime: now,
      });
      saved = await em.save(comment);
      await em.update(
        BlogArticle,
        { id: dto.articleId },
        { commentCount: () => 'comment_count + 1', updateTime: now },
      );
      const a = (await em.findOne(BlogArticle, { where: { id: dto.articleId } }))!;
      articleCommentCount = a.commentCount;
      await em.update(BlogArticle, { id: dto.articleId }, {
        hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
      });
    });
    const author = await this.getAuthor(userId);
    return { comment: { ...saved!, author }, articleCommentCount };
  }

  async toggleLikeComment(userId: string, commentId: string) {
    const comment = await this.commentRepo.findOneBy({ id: commentId });
    if (!comment || comment.status !== 'normal') {
      throw new NotFoundException('评论不存在');
    }
    const existing = await this.likeRepo.findOne({
      where: { userId, targetType: 'comment', targetId: commentId },
    });
    let liked = false;
    let likeCount = 0;
    await this.dataSource.transaction(async (em) => {
      const now = getTimeInt();
      if (existing) {
        await em.delete(BlogLike, existing.id);
        await em.update(
          BlogComment,
          { id: commentId },
          { likeCount: () => 'like_count - 1', updateTime: now },
        );
        liked = false;
      } else {
        const like = em.create(BlogLike, {
          userId,
          targetType: 'comment',
          targetId: commentId,
          createTime: now,
        });
        await em.save(like);
        await em.update(
          BlogComment,
          { id: commentId },
          { likeCount: () => 'like_count + 1', updateTime: now },
        );
        liked = true;
      }
      const c = (await em.findOne(BlogComment, { where: { id: commentId } }))!;
      likeCount = c.likeCount;
    });
    return { liked, likeCount };
  }

  // ============================================================
  // 需登录：个人中心
  // ============================================================

  async myArticles(userId: string, query: QueryMyArticlesDto) {
    const { status, page = 1, pageSize = 10 } = query;
    const qb = this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where('article.userId = :userId', { userId });
    if (status) {
      qb.andWhere('article.status = :status', { status });
    } else {
      qb.andWhere("article.status != 'deleted'");
    }
    qb.orderBy('article.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async myFavorites(userId: string, query: QueryMyArticlesDto) {
    const { page = 1, pageSize = 10 } = query;
    const [favs, total] = await this.favoriteRepo.findAndCount({
      where: { userId },
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const articleIds = favs.map((f) => f.articleId);
    const articles = articleIds.length
      ? await this.articleRepo.find({ where: { id: In(articleIds) } })
      : [];
    const artMap = new Map(articles.map((a) => [a.id, a]));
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
    const topics = await this.topicRepo.find({
      where: { userId },
      order: { sort: 'ASC', createTime: 'DESC' },
    });
    const visible = topics.filter((t) => t.status !== 'deleted');
    const countMap = await this.countArticlesByTopic(visible.map((t) => t.id));
    const list = visible.map((t) => ({
      ...t,
      articleCount: countMap.get(t.id) || 0,
    }));
    return { list };
  }

  async likeStates(userId: string, dto: LikeStatesDto) {
    const articleIds = dto.articleIds || [];
    const commentIds = dto.commentIds || [];
    const [likedArticles, likedComments, favoritedArticles] = await Promise.all([
      articleIds.length
        ? this.likeRepo.find({
            where: { userId, targetType: 'article', targetId: In(articleIds) },
          })
        : [],
      commentIds.length
        ? this.likeRepo.find({
            where: { userId, targetType: 'comment', targetId: In(commentIds) },
          })
        : [],
      articleIds.length
        ? this.favoriteRepo.find({
            where: { userId, articleId: In(articleIds) },
          })
        : [],
    ]);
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
    const { status, keyword, page = 1, pageSize = 10 } = query;
    const qb = this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where('1 = 1');
    if (status) qb.andWhere('article.status = :status', { status });
    if (keyword) {
      qb.andWhere('(article.title LIKE :kw OR article.summary LIKE :kw)', {
        kw: `%${keyword}%`,
      });
    }
    qb.orderBy('article.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    return { list: await this.decorateArticles(list), total, page, pageSize };
  }

  async adminDeleteArticle(id: string) {
    const article = await this.articleRepo.findOneBy({ id });
    if (!article) throw new NotFoundException('文章不存在');
    article.status = 'deleted';
    article.updateTime = getTimeInt();
    return this.articleRepo.save(article);
  }

  async adminComments(query: QueryAdminCommentsDto) {
    const { keyword, articleId, page = 1, pageSize = 10 } = query;
    const qb = this.commentRepo
      .createQueryBuilder('comment')
      .where('1 = 1');
    if (articleId) qb.andWhere('comment.articleId = :articleId', { articleId });
    if (keyword) {
      qb.andWhere('comment.content LIKE :kw', { kw: `%${keyword}%` });
    }
    qb.orderBy('comment.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [list, total] = await qb.getManyAndCount();
    // 附加作者 + 文章标题
    const withAuthor = await this.attachAuthors(list);
    const articleIds = [
      ...new Set(withAuthor.map((c) => c.articleId).filter(Boolean)),
    ];
    const articles = articleIds.length
      ? await this.articleRepo.find({ where: { id: In(articleIds) } })
      : [];
    const artMap = new Map(articles.map((a) => [a.id, a]));
    const result = withAuthor.map((c) => ({
      ...c,
      articleTitle: artMap.get(c.articleId)?.title || null,
    }));
    return { list: result, total, page, pageSize };
  }

  async adminDeleteComment(id: string) {
    const comment = await this.commentRepo.findOneBy({ id });
    if (!comment) throw new NotFoundException('评论不存在');
    comment.status = 'deleted';
    comment.updateTime = getTimeInt();
    return this.commentRepo.save(comment);
  }
}
