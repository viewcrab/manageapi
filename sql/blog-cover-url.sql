-- ============================================================
-- 博客：blog_article 增加封面永久免登录地址列
-- 数据库: itv_all
-- 说明: 封面在写文章页上传到储存区后，通过 /api/file/address(perm-anon)
--   生成永久免登录地址存储于此，展示时优先使用，不再走 perm-stream/:id
-- 执行: mysql -uroot -proot itv_all < sql/blog-cover-url.sql
-- ============================================================

ALTER TABLE `blog_article`
  ADD COLUMN `cover_url` VARCHAR(255) NULL DEFAULT NULL
    COMMENT '封面永久免登录地址（perm-anon）'
    AFTER `cover_file_id`;

-- 验证
SHOW COLUMNS FROM `blog_article` LIKE 'cover_url';
