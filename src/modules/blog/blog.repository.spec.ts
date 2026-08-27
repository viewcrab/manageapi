// modules/blog/blog.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BlogRepository } from './blog.repository';
import { BlogTopic } from './entities/blog-topic.entity';
import { BlogArticle } from './entities/blog-article.entity';
import { BlogComment } from './entities/blog-comment.entity';
import { BlogLike } from './entities/blog-like.entity';
import { BlogFavorite } from './entities/blog-favorite.entity';
import { User } from '@app/entities/user.entity';

function createMockQB() {
  return {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
    getRawMany: jest.fn(),
    execute: jest.fn(),
  };
}

function makeEm() {
  return {
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOne: jest.fn(),
  };
}

describe('BlogRepository', () => {
  let repository: BlogRepository;
  let dataSource: any;
  let qbs: Record<string, any>;
  let repos: Record<string, any>;

  const article = {
    id: 'article_1',
    userId: 'user_1',
    topicId: null,
    title: '测试',
    status: 'published',
    viewCount: 10,
    likeCount: 2,
    commentCount: 3,
    hotScore: 20,
    createTime: 100,
    updateTime: 100,
  } as BlogArticle;

  beforeEach(async () => {
    qbs = {};
    for (const key of ['topic', 'article', 'comment', 'like', 'favorite']) {
      qbs[key] = createMockQB();
    }
    repos = {
      topic: {
        findOneBy: jest.fn(),
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(qbs.topic),
      },
      article: {
        findOneBy: jest.fn(),
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(qbs.article),
      },
      comment: {
        findOneBy: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(qbs.comment),
      },
      like: {
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(qbs.like),
      },
      favorite: {
        findOne: jest.fn(),
        find: jest.fn(),
        findAndCount: jest.fn(),
        create: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(qbs.favorite),
      },
      user: {
        findOneBy: jest.fn(),
        find: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue(createMockQB()),
      },
    };
    dataSource = {
      query: jest.fn().mockResolvedValue([]),
      transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogRepository,
        { provide: getRepositoryToken(BlogTopic), useValue: repos.topic },
        { provide: getRepositoryToken(BlogArticle), useValue: repos.article },
        { provide: getRepositoryToken(BlogComment), useValue: repos.comment },
        { provide: getRepositoryToken(BlogLike), useValue: repos.like },
        { provide: getRepositoryToken(BlogFavorite), useValue: repos.favorite },
        { provide: getRepositoryToken(User), useValue: repos.user },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    repository = module.get<BlogRepository>(BlogRepository);
  });

  it('应该被定义', () => {
    expect(repository).toBeDefined();
  });

  describe('ensureTables', () => {
    it('执行 5 条 DDL + 幂等补齐 cover_url', async () => {
      // 列已存在：仅多 1 次列检查，不执行 ALTER
      dataSource.query.mockResolvedValue([{ c: '1' }]);
      await repository.ensureTables();
      expect(dataSource.query).toHaveBeenCalledTimes(6);
      expect(dataSource.query).not.toHaveBeenCalledWith(
        expect.stringContaining('ADD COLUMN `cover_url`'),
      );

      // 列缺失：追加 ALTER 补齐
      dataSource.query.mockReset();
      dataSource.query.mockResolvedValue([{ c: '0' }]);
      await repository.ensureTables();
      expect(dataSource.query).toHaveBeenCalledTimes(7);
      expect(dataSource.query).toHaveBeenLastCalledWith(
        expect.stringContaining('ADD COLUMN `cover_url` VARCHAR(255)'),
      );
    });
  });

  describe('用户/专题查询', () => {
    it('findUserById / findUsersByIds（空列表短路）', async () => {
      repos.user.findOneBy.mockResolvedValue({ id: 'user_1' });
      expect(await repository.findUserById('user_1')).toEqual({ id: 'user_1' });
      expect(await repository.findUsersByIds([])).toEqual([]);
      repos.user.find.mockResolvedValue([{ id: 'user_1' }]);
      expect(await repository.findUsersByIds(['user_1'])).toHaveLength(1);
    });

    it('findTopicById / findPublishedTopicById / findTopicBySlug', async () => {
      repos.topic.findOneBy.mockResolvedValue({ id: 'topic_1' });
      expect(await repository.findTopicById('topic_1')).toEqual({
        id: 'topic_1',
      });
      expect(await repository.findTopicBySlug('x')).toEqual({ id: 'topic_1' });
      repos.topic.findOne.mockResolvedValue({ id: 'topic_1' });
      expect(await repository.findPublishedTopicById('topic_1')).toEqual({
        id: 'topic_1',
      });
    });

    it('createTopic / saveTopic 透传', () => {
      repos.topic.create.mockReturnValue({} as BlogTopic);
      repos.topic.save.mockResolvedValue({} as BlogTopic);
      expect(repository.createTopic({} as any)).toBeDefined();
      expect(repository.saveTopic({} as BlogTopic)).resolves.toBeDefined();
    });

    it('listTopics 支持按用户/关键词过滤', async () => {
      qbs.topic.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.listTopics(undefined, undefined, 1, 10);
      expect(qbs.topic.andWhere).not.toHaveBeenCalled();
      await repository.listTopics('user_1', undefined, 1, 10);
      expect(qbs.topic.andWhere).toHaveBeenCalledWith(
        'topic.userId = :userId',
        { userId: 'user_1' },
      );
      await repository.listTopics(undefined, 'AI', 1, 10);
      expect(qbs.topic.andWhere).toHaveBeenLastCalledWith(
        'topic.name LIKE :kw',
        { kw: '%AI%' },
      );
    });

    it('findTopicsByIds 空列表短路；countArticlesByTopic 聚合', async () => {
      expect(await repository.findTopicsByIds([])).toEqual([]);
      qbs.article.getRawMany.mockResolvedValue([
        { topicId: 't1', cnt: '3' },
        { topicId: 't2', cnt: '0' },
      ]);
      const map = await repository.countArticlesByTopic(['t1', 't2']);
      expect(map.get('t1')).toBe(3);
      expect(map.get('t2')).toBe(0);
      expect(map.has('t9')).toBe(false);
    });

    it('softDeleteTopicWithArticles 事务内标记专题并移出文章', async () => {
      const em = makeEm();
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof em) => Promise<unknown>) => cb(em),
      );
      await repository.softDeleteTopicWithArticles('topic_1');
      expect(em.update).toHaveBeenCalledWith(
        BlogTopic,
        { id: 'topic_1' },
        expect.objectContaining({ status: 'deleted' }),
      );
      expect(em.update).toHaveBeenCalledWith(
        BlogArticle,
        { topicId: 'topic_1' },
        { topicId: null },
      );
    });
  });

  describe('文章查询', () => {
    it('findArticleById / findPublishedArticleById / createArticle / saveArticle', async () => {
      repos.article.findOneBy.mockResolvedValue(article);
      expect(await repository.findArticleById('a1')).toBe(article);
      repos.article.findOne.mockResolvedValue(article);
      expect(await repository.findPublishedArticleById('a1')).toBe(article);
      repos.article.create.mockReturnValue(article);
      repos.article.save.mockResolvedValue(article);
      expect(repository.createArticle({} as any)).toBe(article);
      expect(await repository.saveArticle(article)).toBe(article);
    });

    it('incrementViewCount 构造更新 SQL', async () => {
      qbs.article.execute.mockResolvedValue({ affected: 1 });
      await repository.incrementViewCount('a1');
      expect(qbs.article.set).toHaveBeenCalledWith({
        viewCount: expect.any(Function),
        hotScore: expect.any(Function),
      });
      expect(qbs.article.where).toHaveBeenCalledWith('id = :id', {
        id: 'a1',
      });
    });

    it('recommend 按热度排序', async () => {
      qbs.article.getManyAndCount.mockResolvedValue([[article], 1]);
      const [list, total] = await repository.recommend(1, 10);
      expect(list).toHaveLength(1);
      expect(total).toBe(1);
    });

    it('listArticles 支持 hot 排序与关键词过滤', async () => {
      qbs.article.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.listArticles({ order: 'hot', keyword: '测试' });
      expect(qbs.article.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('title LIKE :kw'),
        { kw: '%测试%' },
      );
      qbs.article.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.listArticles({ order: 'latest' });
      expect(qbs.article.orderBy).toHaveBeenCalledWith(
        'article.publishTime',
        'DESC',
      );
    });

    it('listArticlesByTopic / myArticles / adminArticles / findArticlesByIds', async () => {
      qbs.article.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.listArticlesByTopic('t1', 1, 10);
      expect(qbs.article.where).toHaveBeenCalledWith(
        'article.topicId = :topicId',
        { topicId: 't1' },
      );

      await repository.myArticles('user_1', { status: 'draft' });
      expect(qbs.article.andWhere).toHaveBeenCalledWith(
        'article.status = :status',
        { status: 'draft' },
      );
      await repository.myArticles('user_1', {});
      expect(qbs.article.andWhere).toHaveBeenCalledWith(
        "article.status != 'deleted'",
      );

      await repository.adminArticles({ keyword: 'x' });
      expect(qbs.article.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('title LIKE :kw'),
        { kw: '%x%' },
      );

      expect(await repository.findArticlesByIds([])).toEqual([]);
      repos.article.find.mockResolvedValue([article]);
      expect(await repository.findArticlesByIds(['a1'])).toHaveLength(1);
    });
  });

  describe('评论', () => {
    it('findCommentById / createComment / saveComment / listComments / adminComments', async () => {
      repos.comment.findOneBy.mockResolvedValue({ id: 'c1' } as BlogComment);
      expect(await repository.findCommentById('c1')).toEqual({ id: 'c1' });
      repos.comment.create.mockReturnValue({} as BlogComment);
      repos.comment.save.mockResolvedValue({} as BlogComment);
      expect(repository.createComment({} as any)).toBeDefined();
      expect(repository.saveComment({} as BlogComment)).resolves.toBeDefined();

      qbs.comment.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.listComments('a1', 1, 10);
      expect(qbs.comment.where).toHaveBeenCalledWith(
        'comment.articleId = :articleId',
        { articleId: 'a1' },
      );

      await repository.adminComments({ keyword: 'x', articleId: 'a1' });
      expect(qbs.comment.andWhere).toHaveBeenCalledWith(
        'comment.content LIKE :kw',
        { kw: '%x%' },
      );
    });

    it('createCommentTx 事务内插入评论 + 计数 + 热度重算', async () => {
      const em = makeEm();
      em.create.mockReturnValue({ id: 'c_new' } as BlogComment);
      em.save.mockResolvedValue({ id: 'c_new' } as BlogComment);
      em.update.mockResolvedValue({});
      em.findOne.mockResolvedValue({ ...article, commentCount: 4 });
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof em) => Promise<unknown>) => cb(em),
      );

      const result = await repository.createCommentTx('user_1', {
        articleId: 'a1',
        content: '评论',
      });

      expect(result.saved).toEqual({ id: 'c_new' });
      expect(result.articleCommentCount).toBe(4);
      expect(em.update).toHaveBeenCalledWith(
        BlogArticle,
        { id: 'a1' },
        expect.objectContaining({ commentCount: expect.any(Function) }),
      );
    });
  });

  describe('点赞/收藏', () => {
    it('findArticleLike / findCommentLike / findLikesByTargets（空短路）', async () => {
      repos.like.findOne.mockResolvedValue({ id: 'l1' } as BlogLike);
      expect(await repository.findArticleLike('u1', 'a1')).toEqual({
        id: 'l1',
      });
      expect(await repository.findCommentLike('u1', 'c1')).toEqual({
        id: 'l1',
      });
      expect(await repository.findLikesByTargets('u1', 'article', [])).toEqual(
        [],
      );
    });

    it('toggleArticleLike 点赞（事务内写入并重算热度）', async () => {
      repos.like.findOne.mockResolvedValue(null);
      const em = makeEm();
      em.create.mockReturnValue({ id: 'l_new' } as BlogLike);
      em.save.mockResolvedValue({ id: 'l_new' } as BlogLike);
      em.update.mockResolvedValue({});
      em.findOne.mockResolvedValue({ ...article, likeCount: 3 });
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof em) => Promise<unknown>) => cb(em),
      );

      const result = await repository.toggleArticleLike('user_1', 'a1');
      expect(result.liked).toBe(true);
      expect(result.likeCount).toBe(3);
      expect(em.update).toHaveBeenCalledWith(
        BlogArticle,
        { id: 'a1' },
        expect.objectContaining({ likeCount: expect.any(Function) }),
      );
    });

    it('toggleCommentLike 取消点赞', async () => {
      repos.like.findOne.mockResolvedValue({ id: 'l1' } as BlogLike);
      const em = makeEm();
      em.delete.mockResolvedValue({});
      em.update.mockResolvedValue({});
      em.findOne.mockResolvedValue({ id: 'c1', likeCount: 0 });
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof em) => Promise<unknown>) => cb(em),
      );

      const result = await repository.toggleCommentLike('user_1', 'c1');
      expect(result.liked).toBe(false);
      expect(em.delete).toHaveBeenCalledWith(BlogLike, 'l1');
    });

    it('findFavoriteByUserAndArticle / findFavoritesByUser / findFavoritesByArticleIds', async () => {
      repos.favorite.findOne.mockResolvedValue({ id: 'f1' } as BlogFavorite);
      expect(await repository.findFavoriteByUserAndArticle('u1', 'a1')).toEqual(
        { id: 'f1' },
      );
      repos.favorite.findAndCount.mockResolvedValue([[], 0]);
      const [list, total] = await repository.findFavoritesByUser('u1', 1, 10);
      expect(list).toEqual([]);
      expect(total).toBe(0);
      expect(await repository.findFavoritesByArticleIds('u1', [])).toEqual([]);
    });

    it('toggleFavorite 收藏', async () => {
      repos.favorite.findOne.mockResolvedValue(null);
      const em = makeEm();
      em.create.mockReturnValue({ id: 'f_new' } as BlogFavorite);
      em.save.mockResolvedValue({ id: 'f_new' } as BlogFavorite);
      em.update.mockResolvedValue({});
      em.findOne.mockResolvedValue({ ...article, favoriteCount: 1 });
      dataSource.transaction.mockImplementation(
        async (cb: (m: typeof em) => Promise<unknown>) => cb(em),
      );

      const result = await repository.toggleFavorite('user_1', 'a1');
      expect(result.favorited).toBe(true);
      expect(result.favoriteCount).toBe(1);
    });
  });
});
