// modules/blog/blog.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, DeepPartial } from 'typeorm';
import { BlogTopic } from './entities/blog-topic.entity';
import { BlogArticle } from './entities/blog-article.entity';
import { BlogComment } from './entities/blog-comment.entity';
import { BlogLike } from './entities/blog-like.entity';
import { BlogFavorite } from './entities/blog-favorite.entity';
import { User } from '@app/entities/user.entity';
import { getTimeInt } from '@app/utils';
import {
  CreateCommentDto,
  QueryArticleDto,
  QueryMyArticlesDto,
  QueryAdminArticlesDto,
  QueryAdminCommentsDto,
} from './blog.dto';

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

/**
 * 博客仓储层：封装 blog 模块全部实体的数据访问与跨实体事务。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class BlogRepository {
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
  // 建表（幂等，不依赖 synchronize；原 blog.service.ensureTables 下沉）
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

    await this.ensureBlogColumns();
  }

  /** 幂等：blog_article 补齐 cover_url（封面永久免登录地址，perm-anon） */
  private async ensureBlogColumns() {
    const rows: any[] = await this.dataSource.query(
      `SELECT COUNT(*) AS c FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'blog_article'
         AND column_name = 'cover_url'`,
    );
    if (parseInt(rows[0]?.c || '0', 10) === 0) {
      await this.dataSource.query(
        `ALTER TABLE \`blog_article\`
          ADD COLUMN \`cover_url\` VARCHAR(255) NULL DEFAULT NULL
            COMMENT '封面永久免登录地址（perm-anon）' AFTER \`cover_file_id\``,
      );
    }
  }

  // ============================================================
  // 用户（作者信息）
  // ============================================================

  findUserById(id: string): Promise<User | null> {
    return this.userRepo.findOneBy({ id });
  }

  findUsersByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.userRepo.find({ where: { id: In(ids) } });
  }

  // ============================================================
  // 专题
  // ============================================================

  findTopicById(id: string): Promise<BlogTopic | null> {
    return this.topicRepo.findOneBy({ id });
  }

  findPublishedTopicById(id: string): Promise<BlogTopic | null> {
    return this.topicRepo.findOne({ where: { id, status: 'published' } });
  }

  findTopicBySlug(slug: string): Promise<BlogTopic | null> {
    return this.topicRepo.findOneBy({ slug });
  }

  createTopic(partial: DeepPartial<BlogTopic>): BlogTopic {
    return this.topicRepo.create(partial);
  }

  saveTopic(topic: BlogTopic): Promise<BlogTopic> {
    return this.topicRepo.save(topic);
  }

  /** 分页专题（仅已发布） */
  async listTopics(
    userId: string | undefined,
    keyword: string | undefined,
    page: number,
    pageSize: number,
  ) {
    const qb = this.topicRepo
      .createQueryBuilder('topic')
      .where("topic.status = 'published'");
    if (userId) qb.andWhere('topic.userId = :userId', { userId });
    if (keyword) qb.andWhere('topic.name LIKE :kw', { kw: `%${keyword}%` });
    qb.orderBy('topic.sort', 'ASC')
      .addOrderBy('topic.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    return qb.getManyAndCount();
  }

  /** 我的专题（含已删除，供过滤） */
  findTopicsByUserId(userId: string): Promise<BlogTopic[]> {
    return this.topicRepo.find({
      where: { userId },
      order: { sort: 'ASC', createTime: 'DESC' },
    });
  }

  findTopicsByIds(ids: string[]): Promise<BlogTopic[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.topicRepo.find({ where: { id: In(ids) } });
  }

  /** 批量统计专题下已发布文章数 */
  async countArticlesByTopic(topicIds: string[]): Promise<Map<string, number>> {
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

  /** 删除专题（事务）：标记 deleted + 将该专题下文章移出系列 */
  async softDeleteTopicWithArticles(id: string) {
    return this.dataSource.transaction(async (em) => {
      await em.update(
        BlogTopic,
        { id },
        { status: 'deleted', updateTime: getTimeInt() },
      );
      await em.update(BlogArticle, { topicId: id }, { topicId: null });
    });
  }

  // ============================================================
  // 文章
  // ============================================================

  findArticleById(id: string): Promise<BlogArticle | null> {
    return this.articleRepo.findOneBy({ id });
  }

  findPublishedArticleById(id: string): Promise<BlogArticle | null> {
    return this.articleRepo.findOne({
      where: { id, status: 'published' },
    });
  }

  createArticle(partial: DeepPartial<BlogArticle>): BlogArticle {
    return this.articleRepo.create(partial);
  }

  saveArticle(article: BlogArticle): Promise<BlogArticle> {
    return this.articleRepo.save(article);
  }

  /** 浏览量 +1（同时热度 +1） */
  async incrementViewCount(id: string): Promise<void> {
    await this.articleRepo
      .createQueryBuilder()
      .update(BlogArticle)
      .set({
        viewCount: () => 'view_count + 1',
        hotScore: () => 'hot_score + 1',
      })
      .where('id = :id', { id })
      .execute();
  }

  /** 推荐位：按热度排序 */
  async recommend(page: number, pageSize: number) {
    return this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where("article.status = 'published'")
      .orderBy('article.hotScore', 'DESC')
      .addOrderBy('article.publishTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  /** 文章列表：专题/作者/关键词过滤，latest|hot 排序 */
  async listArticles(query: QueryArticleDto) {
    const {
      topicId,
      userId,
      keyword,
      order = 'latest',
      page = 1,
      pageSize = 10,
    } = query;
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
      qb.orderBy('article.hotScore', 'DESC').addOrderBy(
        'article.publishTime',
        'DESC',
      );
    } else {
      qb.orderBy('article.publishTime', 'DESC').addOrderBy(
        'article.createTime',
        'DESC',
      );
    }
    qb.skip((page - 1) * pageSize).take(pageSize);
    return qb.getManyAndCount();
  }

  /** 专题下已发布文章（专题详情用） */
  async listArticlesByTopic(topicId: string, page: number, pageSize: number) {
    return this.articleRepo
      .createQueryBuilder('article')
      .select(ARTICLE_LIST_SELECT)
      .where('article.topicId = :topicId', { topicId })
      .andWhere("article.status = 'published'")
      .orderBy('article.publishTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  /** 我的文章（个人中心，可筛选状态） */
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
    return qb.getManyAndCount();
  }

  /** 管理端文章列表 */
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
    return qb.getManyAndCount();
  }

  findArticlesByIds(ids: string[]): Promise<BlogArticle[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.articleRepo.find({ where: { id: In(ids) } });
  }

  // ============================================================
  // 评论
  // ============================================================

  findCommentById(id: string): Promise<BlogComment | null> {
    return this.commentRepo.findOneBy({ id });
  }

  createComment(partial: DeepPartial<BlogComment>): BlogComment {
    return this.commentRepo.create(partial);
  }

  saveComment(comment: BlogComment): Promise<BlogComment> {
    return this.commentRepo.save(comment);
  }

  /** 文章下评论（正序） */
  async listComments(articleId: string, page: number, pageSize: number) {
    return this.commentRepo
      .createQueryBuilder('comment')
      .where('comment.articleId = :articleId', { articleId })
      .andWhere("comment.status = 'normal'")
      .orderBy('comment.createTime', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  /** 管理端评论列表 */
  async adminComments(query: QueryAdminCommentsDto) {
    const { keyword, articleId, page = 1, pageSize = 10 } = query;
    const qb = this.commentRepo.createQueryBuilder('comment').where('1 = 1');
    if (articleId) qb.andWhere('comment.articleId = :articleId', { articleId });
    if (keyword) {
      qb.andWhere('comment.content LIKE :kw', { kw: `%${keyword}%` });
    }
    qb.orderBy('comment.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    return qb.getManyAndCount();
  }

  /** 发表评论（事务）：插评论 + 文章评论数 +1 + 热度重算 */
  async createCommentTx(
    userId: string,
    dto: CreateCommentDto,
  ): Promise<{ saved: BlogComment; articleCommentCount: number }> {
    return this.dataSource.transaction(async (em) => {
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
      const saved = await em.save(comment);
      await em.update(
        BlogArticle,
        { id: dto.articleId },
        { commentCount: () => 'comment_count + 1', updateTime: now },
      );
      const a = (await em.findOne(BlogArticle, {
        where: { id: dto.articleId },
      }))!;
      await em.update(
        BlogArticle,
        { id: dto.articleId },
        {
          hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
        },
      );
      return { saved, articleCommentCount: a.commentCount };
    });
  }

  // ============================================================
  // 点赞 / 收藏
  // ============================================================

  findArticleLike(userId: string, targetId: string): Promise<BlogLike | null> {
    return this.likeRepo.findOne({
      where: { userId, targetType: 'article', targetId },
    });
  }

  findCommentLike(userId: string, targetId: string): Promise<BlogLike | null> {
    return this.likeRepo.findOne({
      where: { userId, targetType: 'comment', targetId },
    });
  }

  findLikesByTargets(
    userId: string,
    targetType: string,
    targetIds: string[],
  ): Promise<BlogLike[]> {
    if (targetIds.length === 0) return Promise.resolve([]);
    return this.likeRepo.find({
      where: { userId, targetType, targetId: In(targetIds) },
    });
  }

  /** 点赞/取消点赞文章（事务）：±like_count + 热度重算 */
  async toggleArticleLike(
    userId: string,
    articleId: string,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const existing = await this.findArticleLike(userId, articleId);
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
      await em.update(
        BlogArticle,
        { id: articleId },
        {
          hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
        },
      );
    });
    return { liked, likeCount };
  }

  /** 点赞/取消点赞评论（事务）：±like_count */
  async toggleCommentLike(
    userId: string,
    commentId: string,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const existing = await this.findCommentLike(userId, commentId);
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

  findFavoriteByUserAndArticle(
    userId: string,
    articleId: string,
  ): Promise<BlogFavorite | null> {
    return this.favoriteRepo.findOne({ where: { userId, articleId } });
  }

  findFavoritesByUser(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<[BlogFavorite[], number]> {
    return this.favoriteRepo.findAndCount({
      where: { userId },
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  findFavoritesByArticleIds(
    userId: string,
    articleIds: string[],
  ): Promise<BlogFavorite[]> {
    if (articleIds.length === 0) return Promise.resolve([]);
    return this.favoriteRepo.find({
      where: { userId, articleId: In(articleIds) },
    });
  }

  /** 收藏/取消收藏文章（事务）：±favorite_count + 热度重算 */
  async toggleFavorite(
    userId: string,
    articleId: string,
  ): Promise<{ favorited: boolean; favoriteCount: number }> {
    const existing = await this.findFavoriteByUserAndArticle(userId, articleId);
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
      await em.update(
        BlogArticle,
        { id: articleId },
        {
          hotScore: a.viewCount + a.likeCount * 3 + a.commentCount * 5,
        },
      );
    });
    return { favorited, favoriteCount };
  }
}
