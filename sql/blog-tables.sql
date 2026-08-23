-- ============================================================
-- 博客模块建表脚本（手动执行备用；应用启动时 BlogModule.onModuleInit
-- 会以 CREATE TABLE IF NOT EXISTS 幂等建表，本脚本用于人工初始化/备份）
-- 库：itv_all
-- ============================================================

CREATE TABLE IF NOT EXISTS `blog_topic` (
  `id` VARCHAR(16) NOT NULL,
  `user_id` VARCHAR(255) NOT NULL COMMENT '作者 user.id',
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `description` VARCHAR(500) NULL,
  `cover_file_id` VARCHAR(16) NULL COMMENT 'file_record.id',
  `sort` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(10) NOT NULL DEFAULT 'published',
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  `update_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_topic_slug` (`slug`),
  KEY `idx_topic_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='博客专题（系列）';

CREATE TABLE IF NOT EXISTS `blog_article` (
  `id` VARCHAR(16) NOT NULL,
  `user_id` VARCHAR(255) NOT NULL COMMENT '作者 user.id',
  `topic_id` VARCHAR(16) NULL COMMENT 'blog_topic.id',
  `title` VARCHAR(200) NOT NULL,
  `summary` VARCHAR(500) NULL,
  `content` MEDIUMTEXT NOT NULL COMMENT 'Markdown 源文本',
  `cover_file_id` VARCHAR(16) NULL COMMENT 'file_record.id',
  `status` VARCHAR(10) NOT NULL DEFAULT 'draft' COMMENT 'draft/published/deleted',
  `view_count` INT NOT NULL DEFAULT 0,
  `like_count` INT NOT NULL DEFAULT 0,
  `favorite_count` INT NOT NULL DEFAULT 0,
  `comment_count` INT NOT NULL DEFAULT 0,
  `hot_score` INT NOT NULL DEFAULT 0 COMMENT 'view + like*3 + comment*5',
  `publish_time` INT UNSIGNED NULL,
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  `update_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_article_user` (`user_id`),
  KEY `idx_article_topic` (`topic_id`),
  KEY `idx_article_publish` (`status`,`publish_time`),
  KEY `idx_article_hot` (`status`,`hot_score`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='博客文章';

CREATE TABLE IF NOT EXISTS `blog_comment` (
  `id` VARCHAR(16) NOT NULL,
  `article_id` VARCHAR(16) NOT NULL COMMENT 'blog_article.id',
  `user_id` VARCHAR(255) NOT NULL COMMENT '评论人 user.id',
  `content` TEXT NOT NULL,
  `like_count` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(10) NOT NULL DEFAULT 'normal' COMMENT 'normal/deleted',
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  `update_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_comment_article` (`article_id`),
  KEY `idx_comment_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='博客评论（单层）';

CREATE TABLE IF NOT EXISTS `blog_like` (
  `id` VARCHAR(16) NOT NULL,
  `user_id` VARCHAR(255) NOT NULL,
  `target_type` VARCHAR(10) NOT NULL COMMENT 'article/comment',
  `target_id` VARCHAR(16) NOT NULL,
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_like_user_target` (`user_id`,`target_type`,`target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='博客点赞';

CREATE TABLE IF NOT EXISTS `blog_favorite` (
  `id` VARCHAR(16) NOT NULL,
  `user_id` VARCHAR(255) NOT NULL,
  `article_id` VARCHAR(16) NOT NULL COMMENT 'blog_article.id',
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fav_user_article` (`user_id`,`article_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='博客收藏';
