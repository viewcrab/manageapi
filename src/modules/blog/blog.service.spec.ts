// modules/blog/blog.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { BlogService } from './blog.service';
import { BlogRepository } from './blog.repository';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

describe('BlogService', () => {
  let service: BlogService;
  let repo: any;

  const author = {
    id: 'user_1',
    userCode: 'zhangsan',
    name: '张三',
    nickname: null,
    avatar: null,
  };

  const article = {
    id: 'article_1',
    userId: 'user_1',
    topicId: null,
    title: '测试文章',
    summary: '摘要',
    content: '正文',
    coverFileId: null,
    status: 'published',
    viewCount: 10,
    likeCount: 1,
    favoriteCount: 0,
    commentCount: 0,
    hotScore: 13,
    publishTime: 1234567890,
    createTime: 1234567890,
    updateTime: 1234567890,
  };

  const topic = {
    id: 'topic_1',
    userId: 'user_1',
    name: '测试专题',
    slug: 'test-topic',
    description: null,
    coverFileId: null,
    sort: 0,
    status: 'published',
    createTime: 1234567890,
    updateTime: 1234567890,
  };

  beforeEach(async () => {
    repo = {
      ensureTables: jest.fn(),
      findUserById: jest.fn(),
      findUsersByIds: jest.fn(),
      findTopicById: jest.fn(),
      findPublishedTopicById: jest.fn(),
      findTopicBySlug: jest.fn(),
      createTopic: jest.fn(),
      saveTopic: jest.fn(),
      listTopics: jest.fn(),
      findTopicsByUserId: jest.fn(),
      findTopicsByIds: jest.fn(),
      countArticlesByTopic: jest.fn(),
      softDeleteTopicWithArticles: jest.fn(),
      findArticleById: jest.fn(),
      findPublishedArticleById: jest.fn(),
      createArticle: jest.fn(),
      saveArticle: jest.fn(),
      incrementViewCount: jest.fn(),
      recommend: jest.fn(),
      listArticles: jest.fn(),
      listArticlesByTopic: jest.fn(),
      myArticles: jest.fn(),
      adminArticles: jest.fn(),
      findArticlesByIds: jest.fn(),
      findCommentById: jest.fn(),
      createComment: jest.fn(),
      saveComment: jest.fn(),
      listComments: jest.fn(),
      adminComments: jest.fn(),
      createCommentTx: jest.fn(),
      findArticleLike: jest.fn(),
      findCommentLike: jest.fn(),
      findLikesByTargets: jest.fn(),
      toggleArticleLike: jest.fn(),
      toggleCommentLike: jest.fn(),
      findFavoriteByUserAndArticle: jest.fn(),
      findFavoritesByUser: jest.fn(),
      findFavoritesByArticleIds: jest.fn(),
      toggleFavorite: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogService,
        {
          provide: BlogRepository,
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<BlogService>(BlogService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('articleDetail', () => {
    it('文章不存在时抛出 NotFound', async () => {
      repo.findPublishedArticleById.mockResolvedValue(null);
      await expect(service.articleDetail('no_such')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('浏览量 +1 并返回带作者的详情', async () => {
      repo.findPublishedArticleById.mockResolvedValue({ ...article });
      repo.incrementViewCount.mockResolvedValue(undefined);
      repo.findUserById.mockResolvedValue(author);

      const result = await service.articleDetail('article_1');

      expect(repo.incrementViewCount).toHaveBeenCalledWith('article_1');
      expect(result.viewCount).toBe(11);
      expect(result.hotScore).toBe(14);
      expect(result.author).toEqual(expect.objectContaining({ id: 'user_1' }));
    });
  });

  describe('createArticle', () => {
    it('status=draft 时创建草稿（publishTime 为 null）', async () => {
      repo.createArticle.mockReturnValue({ ...article });
      repo.saveArticle.mockResolvedValue({ ...article, status: 'draft' });
      repo.findUserById.mockResolvedValue(author);

      const result = await service.createArticle('user_1', {
        title: '草稿',
        content: '内容',
      });

      expect(repo.createArticle).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'draft', publishTime: null }),
      );
      expect(result.status).toBe('draft');
    });

    it('status=published 时创建已发布文章（publishTime 赋值）', async () => {
      repo.createArticle.mockReturnValue({ ...article });
      repo.saveArticle.mockResolvedValue({ ...article });
      repo.findUserById.mockResolvedValue(author);

      await service.createArticle('user_1', {
        title: '发布',
        content: '内容',
        status: 'published',
      });

      expect(repo.createArticle).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'published',
          publishTime: expect.any(Number),
        }),
      );
    });
  });

  describe('updateArticle', () => {
    it('非作者更新抛出 Forbidden', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      await expect(
        service.updateArticle('user_999', 'article_1', { title: 'x' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('首次发布时补 publishTime', async () => {
      const draftArticle = { ...article, status: 'draft', publishTime: null };
      repo.findArticleById.mockResolvedValue(draftArticle);
      repo.saveArticle.mockResolvedValue({
        ...draftArticle,
        status: 'published',
      });
      repo.findUserById.mockResolvedValue(author);

      const result = await service.updateArticle('user_1', 'article_1', {
        status: 'published',
      });

      expect(repo.saveArticle).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'published',
          publishTime: expect.any(Number),
        }),
      );
      expect(result.status).toBe('published');
    });
  });

  describe('deleteArticle', () => {
    it('非作者删除抛出 Forbidden', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      await expect(
        service.deleteArticle('user_999', 'article_1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('作者软删除置 status=deleted', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      repo.saveArticle.mockResolvedValue({ ...article, status: 'deleted' });

      await service.deleteArticle('user_1', 'article_1');

      expect(repo.saveArticle).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'deleted' }),
      );
    });
  });

  describe('createTopic', () => {
    it('slug 已被占用（非删除）时抛出 BadRequest', async () => {
      repo.findTopicBySlug.mockResolvedValue({ ...topic });
      await expect(
        service.createTopic('user_1', { name: 'x', slug: 'test-topic' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('slug 可用时创建专题', async () => {
      repo.findTopicBySlug.mockResolvedValue(null);
      repo.createTopic.mockReturnValue({ ...topic });
      repo.saveTopic.mockResolvedValue({ ...topic });

      const result = await service.createTopic('user_1', {
        name: '测试专题',
        slug: 'test-topic',
      });

      expect(result.slug).toBe('test-topic');
    });
  });

  describe('updateTopic', () => {
    it('改 slug 与已存在专题冲突时抛出 BadRequest', async () => {
      repo.findTopicById.mockResolvedValue({ ...topic });
      repo.findTopicBySlug.mockResolvedValue({ ...topic, id: 'topic_2' });

      await expect(
        service.updateTopic('user_1', 'topic_1', { slug: 'new-slug' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('改名成功', async () => {
      repo.findTopicById.mockResolvedValue({ ...topic });
      repo.saveTopic.mockResolvedValue({ ...topic, name: '新名字' });

      const result = await service.updateTopic('user_1', 'topic_1', {
        name: '新名字',
      });

      expect(repo.saveTopic).toHaveBeenCalledWith(
        expect.objectContaining({ name: '新名字' }),
      );
      expect(result.name).toBe('新名字');
    });
  });

  describe('deleteTopic', () => {
    it('非作者删除抛出 Forbidden', async () => {
      repo.findTopicById.mockResolvedValue({ ...topic });
      await expect(service.deleteTopic('user_999', 'topic_1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('作者删除时调用 softDeleteTopicWithArticles', async () => {
      repo.findTopicById.mockResolvedValue({ ...topic });
      repo.softDeleteTopicWithArticles.mockResolvedValue(undefined);

      const result = await service.deleteTopic('user_1', 'topic_1');

      expect(repo.softDeleteTopicWithArticles).toHaveBeenCalledWith('topic_1');
      expect(result.status).toBe('deleted');
    });
  });

  describe('toggleLikeArticle / toggleFavorite / toggleLikeComment', () => {
    it('未发布文章点赞抛出 NotFound', async () => {
      repo.findArticleById.mockResolvedValue({
        ...article,
        status: 'draft',
      });
      await expect(
        service.toggleLikeArticle('user_1', 'article_1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('已发布文章点赞委托仓储层', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      repo.toggleArticleLike.mockResolvedValue({ liked: true });

      const result = await service.toggleLikeArticle('user_1', 'article_1');

      expect(repo.toggleArticleLike).toHaveBeenCalledWith(
        'user_1',
        'article_1',
      );
      expect(result).toEqual({ liked: true });
    });

    it('收藏时文章必须已发布', async () => {
      repo.findArticleById.mockResolvedValue(null);
      await expect(
        service.toggleFavorite('user_1', 'article_1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('评论必须为 normal 状态才能点赞', async () => {
      repo.findCommentById.mockResolvedValue({
        id: 'c_1',
        status: 'deleted',
      });
      await expect(service.toggleLikeComment('user_1', 'c_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createComment', () => {
    it('未发布文章评论抛出 NotFound', async () => {
      repo.findArticleById.mockResolvedValue({ ...article, status: 'draft' });
      await expect(
        service.createComment('user_1', {
          articleId: 'article_1',
          content: 'x',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('正常评论返回 comment + 作者 + 评论数', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      repo.createCommentTx.mockResolvedValue({
        saved: { id: 'c_1', userId: 'user_1', content: 'x' },
        articleCommentCount: 1,
      });
      repo.findUserById.mockResolvedValue(author);

      const result = await service.createComment('user_1', {
        articleId: 'article_1',
        content: 'x',
      });

      expect(result.comment.author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
      expect(result.articleCommentCount).toBe(1);
    });
  });

  describe('recommend / listArticles', () => {
    it('recommend 空列表时直接返回（不触发作者查询）', async () => {
      repo.recommend.mockResolvedValue([[], 0]);

      const result = await service.recommend({ page: 1, pageSize: 10 });

      expect(result.list).toEqual([]);
      expect(result.total).toBe(0);
      expect(repo.findUsersByIds).not.toHaveBeenCalled();
    });

    it('listArticles 附加作者信息', async () => {
      repo.listArticles.mockResolvedValue([[article], 1]);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findTopicsByIds.mockResolvedValue([]);

      const result = await service.listArticles({ page: 1, pageSize: 10 });

      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
    });
  });

  describe('myFavorites', () => {
    it('只返回已发布文章，并按收藏时间倒序', async () => {
      const favA = { articleId: 'a', createTime: 1000 };
      const favB = { articleId: 'b', createTime: 2000 };
      repo.findFavoritesByUser.mockResolvedValue([[favA, favB], 2]);
      repo.findArticlesByIds.mockResolvedValue([
        { ...article, id: 'a' },
        { ...article, id: 'b' },
      ]);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findTopicsByIds.mockResolvedValue([]);

      const result = await service.myFavorites('user_1', {
        page: 1,
        pageSize: 10,
      });

      expect(result.list.map((i: any) => i.id)).toEqual(['b', 'a']);
    });

    it('过滤非 published 文章', async () => {
      repo.findFavoritesByUser.mockResolvedValue([
        [{ articleId: 'draft_a' }],
        1,
      ]);
      repo.findArticlesByIds.mockResolvedValue([
        { ...article, id: 'draft_a', status: 'draft' },
      ]);

      const result = await service.myFavorites('user_1', {
        page: 1,
        pageSize: 10,
      });

      expect(result.list).toEqual([]);
    });
  });

  describe('likeStates', () => {
    it('返回按目标去重的 id 列表', async () => {
      repo.findLikesByTargets
        .mockResolvedValueOnce([{ targetId: 'a' }, { targetId: 'b' }])
        .mockResolvedValueOnce([{ targetId: 'c' }]);
      repo.findFavoritesByArticleIds.mockResolvedValue([{ articleId: 'a' }]);

      const result = await service.likeStates('user_1', {
        articleIds: ['a', 'b'],
        commentIds: ['c'],
      });

      expect(result.likedArticles).toEqual(['a', 'b']);
      expect(result.likedComments).toEqual(['c']);
      expect(result.favoritedArticles).toEqual(['a']);
    });
  });

  describe('listTopics', () => {
    it('附加文章数 + 作者', async () => {
      repo.listTopics.mockResolvedValue([[topic], 1]);
      repo.countArticlesByTopic.mockResolvedValue(new Map([['topic_1', 5]]));
      repo.findUsersByIds.mockResolvedValue([author]);

      const result = await service.listTopics({
        page: 1,
        pageSize: 10,
      });

      expect(result.list[0].articleCount).toBe(5);
      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
      expect(repo.listTopics).toHaveBeenCalledWith(undefined, undefined, 1, 10);
    });
  });

  describe('topicDetail', () => {
    it('专题不存在抛出 NotFound', async () => {
      repo.findPublishedTopicById.mockResolvedValue(null);
      await expect(
        service.topicDetail('nope', { page: 1, pageSize: 10 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('返回专题 + 文章分页', async () => {
      repo.findPublishedTopicById.mockResolvedValue({ ...topic });
      repo.listArticlesByTopic.mockResolvedValue([
        [{ ...article, topicId: 'topic_1' }],
        1,
      ]);
      repo.findUserById.mockResolvedValue(author);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findTopicsByIds.mockResolvedValue([topic]);

      const result = await service.topicDetail('topic_1', {
        page: 1,
        pageSize: 10,
      });

      expect(result.author).toEqual(expect.objectContaining({ id: 'user_1' }));
      expect(result.articleCount).toBe(1);
      expect(result.articles.list[0].topic).toEqual(
        expect.objectContaining({ id: 'topic_1' }),
      );
    });
  });

  describe('listComments', () => {
    it('附加作者信息', async () => {
      const comment = { id: 'c_1', articleId: 'article_1', userId: 'user_1' };
      repo.listComments.mockResolvedValue([[comment], 1]);
      repo.findUsersByIds.mockResolvedValue([author]);

      const result = await service.listComments({
        articleId: 'article_1',
        page: 1,
        pageSize: 20,
      });

      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
    });
  });

  describe('editorArticle', () => {
    it('非作者查看抛出 Forbidden', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      await expect(
        service.editorArticle('user_999', 'article_1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('作者查看返回全文（含作者/专题）', async () => {
      repo.findArticleById.mockResolvedValue({ ...article });
      repo.findUserById.mockResolvedValue(author);

      const result = await service.editorArticle('user_1', 'article_1');

      expect(result.author).toEqual(expect.objectContaining({ id: 'user_1' }));
    });
  });

  describe('myArticles / myTopics', () => {
    it('myArticles 附加作者', async () => {
      repo.myArticles.mockResolvedValue([[article], 1]);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findTopicsByIds.mockResolvedValue([]);

      const result = await service.myArticles('user_1', {
        page: 1,
        pageSize: 10,
      });

      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
    });

    it('myTopics 过滤已删除专题并附加文章数', async () => {
      const deletedTopic = { ...topic, id: 'topic_9', status: 'deleted' };
      repo.findTopicsByUserId.mockResolvedValue([topic, deletedTopic]);
      repo.countArticlesByTopic.mockResolvedValue(new Map([['topic_1', 2]]));

      const result = await service.myTopics('user_1');

      expect(result.list).toHaveLength(1);
      expect(result.list[0].articleCount).toBe(2);
    });
  });

  describe('管理端', () => {
    it('adminArticles 返回装饰后的文章', async () => {
      repo.adminArticles.mockResolvedValue([[article], 1]);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findTopicsByIds.mockResolvedValue([]);

      const result = await service.adminArticles({ page: 1, pageSize: 10 });

      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
    });

    it('adminDeleteArticle 不存在抛出 NotFound，正常则软删', async () => {
      repo.findArticleById.mockResolvedValue(null);
      await expect(service.adminDeleteArticle('nope')).rejects.toThrow(
        NotFoundException,
      );

      repo.findArticleById.mockResolvedValue({ ...article });
      repo.saveArticle.mockResolvedValue({ ...article, status: 'deleted' });
      const result = await service.adminDeleteArticle('article_1');
      expect(result.status).toBe('deleted');
    });

    it('adminComments 附加作者与文章标题', async () => {
      const comment = { id: 'c_1', articleId: 'article_1', userId: 'user_1' };
      repo.adminComments.mockResolvedValue([[comment], 1]);
      repo.findUsersByIds.mockResolvedValue([author]);
      repo.findArticlesByIds.mockResolvedValue([article]);

      const result = await service.adminComments({ page: 1, pageSize: 10 });

      expect(result.list[0].articleTitle).toBe('测试文章');
      expect(result.list[0].author).toEqual(
        expect.objectContaining({ id: 'user_1' }),
      );
    });

    it('adminDeleteComment 不存在抛出 NotFound，正常则软删', async () => {
      repo.findCommentById.mockResolvedValue(null);
      await expect(service.adminDeleteComment('nope')).rejects.toThrow(
        NotFoundException,
      );

      repo.findCommentById.mockResolvedValue({
        id: 'c_1',
        status: 'normal',
      });
      repo.saveComment.mockResolvedValue({
        id: 'c_1',
        status: 'deleted',
      });
      const result = await service.adminDeleteComment('c_1');
      expect(result.status).toBe('deleted');
    });
  });

  describe('ensureTables / articleDetail 带专题', () => {
    it('ensureTables 委托仓储层', async () => {
      repo.ensureTables.mockResolvedValue(undefined);
      await service.ensureTables();
      expect(repo.ensureTables).toHaveBeenCalled();
    });

    it('articleDetail 带 topicId 时附加专题', async () => {
      const withTopic = { ...article, topicId: 'topic_1' };
      repo.findPublishedArticleById.mockResolvedValue(withTopic);
      repo.incrementViewCount.mockResolvedValue(undefined);
      repo.findUserById.mockResolvedValue(author);
      repo.findTopicById.mockResolvedValue(topic);

      const result = await service.articleDetail('article_1');

      expect(result.topic).toEqual(expect.objectContaining({ id: 'topic_1' }));
    });
  });
});
