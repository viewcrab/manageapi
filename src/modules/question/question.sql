-- 试题表
CREATE TABLE IF NOT EXISTS `question` (
  `id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL COMMENT '题目标题',
  `type` enum('JUDGE','SINGLE','MULTI','FILL','ESSAY') NOT NULL DEFAULT 'SINGLE' COMMENT '题型',
  `content` text COMMENT '题目内容',
  `options` json COMMENT '选项（JSON数组，用于选择题）',
  `answer` text COMMENT '正确答案',
  `score` decimal(5,2) NOT NULL DEFAULT '1.00' COMMENT '分值',
  `analysis` text COMMENT '答案解析',
  `difficulty` enum('EASY','MEDIUM','HARD') NOT NULL DEFAULT 'MEDIUM' COMMENT '难度',
  `category_id` varchar(36) DEFAULT NULL COMMENT '分类ID',
  `is_options_random` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否随机排列选项',
  `enabled` varchar(1) NOT NULL DEFAULT 'Y' COMMENT '是否启用',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  `create_user_code` varchar(50) NOT NULL COMMENT '创建人ID',
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`),
  KEY `idx_difficulty` (`difficulty`),
  KEY `idx_enabled` (`enabled`),
  KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='试题表';

-- 试卷表
CREATE TABLE IF NOT EXISTS `exam_paper` (
  `id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL COMMENT '试卷标题',
  `description` text COMMENT '试卷描述',
  `total_score` decimal(8,2) NOT NULL DEFAULT '100.00' COMMENT '总分',
  `pass_score` decimal(8,2) NOT NULL DEFAULT '60.00' COMMENT '及格分数',
  `time_limit` int DEFAULT NULL COMMENT '考试时长(分钟)',
  `is_question_random` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否随机排列题目顺序',
  `enabled` varchar(1) NOT NULL DEFAULT 'Y' COMMENT '是否启用',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  `create_user_code` varchar(50) NOT NULL COMMENT '创建人ID',
  PRIMARY KEY (`id`),
  KEY `idx_enabled` (`enabled`),
  KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='试卷表';

-- 试卷试题关联表
CREATE TABLE IF NOT EXISTS `exam_paper_question` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(36) NOT NULL COMMENT '试卷ID',
  `section_id` varchar(36) DEFAULT NULL COMMENT '部分ID',
  `question_id` varchar(36) NOT NULL COMMENT '试题ID',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序',
  `score` decimal(5,2) NOT NULL COMMENT '该题在试卷中的分值',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_paper_question` (`paper_id`,`question_id`),
  KEY `idx_paper_id` (`paper_id`),
  KEY `idx_section_id` (`section_id`),
  KEY `idx_question_id` (`question_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='试卷试题关联表';

-- 考试记录表
CREATE TABLE IF NOT EXISTS `exam_record` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(36) NOT NULL COMMENT '试卷ID',
  `user_id` varchar(36) NOT NULL COMMENT '用户ID',
  `start_time` bigint NOT NULL COMMENT '开始时间（秒级时间戳）',
  `end_time` bigint DEFAULT NULL COMMENT '结束时间（秒级时间戳）',
  `total_score` decimal(8,2) DEFAULT NULL COMMENT '总得分',
  `status` enum('IN_PROGRESS','SUBMITTED','GRADING','COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS' COMMENT '状态',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  PRIMARY KEY (`id`),
  KEY `idx_paper_id` (`paper_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='考试记录表';

-- 答题记录表
CREATE TABLE IF NOT EXISTS `exam_answer` (
  `id` varchar(36) NOT NULL,
  `record_id` varchar(36) NOT NULL COMMENT '考试记录ID',
  `question_id` varchar(36) NOT NULL COMMENT '试题ID',
  `answer` text COMMENT '用户答案',
  `score` decimal(5,2) DEFAULT NULL COMMENT '得分',
  `is_correct` tinyint(1) DEFAULT NULL COMMENT '是否正确',
  `option_order` json COMMENT '选项随机排列顺序（JSON数组）',
  `grader_id` varchar(36) DEFAULT NULL COMMENT '批改人ID',
  `grade_time` bigint DEFAULT NULL COMMENT '批改时间（秒级时间戳）',
  `comment` text COMMENT '批改评语',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_record_question` (`record_id`,`question_id`),
  KEY `idx_record_id` (`record_id`),
  KEY `idx_question_id` (`question_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='答题记录表';

-- 试题分类表
CREATE TABLE IF NOT EXISTS `question_category` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL COMMENT '分类名称',
  `description` text COMMENT '分类描述',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序',
  `enabled` varchar(1) NOT NULL DEFAULT 'Y' COMMENT '是否启用',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  `create_user_code` varchar(50) NOT NULL COMMENT '创建人ID',
  `mpath` varchar(255) DEFAULT NULL COMMENT '物化路径（用于树形结构）',
  PRIMARY KEY (`id`),
  KEY `idx_enabled` (`enabled`),
  KEY `idx_sort` (`sort`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='试题分类表';

-- 用户错题本表
CREATE TABLE IF NOT EXISTS `user_wrong_question` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL COMMENT '用户ID',
  `question_id` varchar(36) NOT NULL COMMENT '试题ID',
  `record_id` varchar(36) DEFAULT NULL COMMENT '考试记录ID',
  `user_answer` text COMMENT '用户答案',
  `correct_answer` text COMMENT '正确答案',
  `wrong_count` int NOT NULL DEFAULT '1' COMMENT '错误次数',
  `last_wrong_time` bigint NOT NULL COMMENT '最后错误时间（秒级时间戳）',
  `is_mastered` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已掌握',
  `mastered_time` bigint DEFAULT NULL COMMENT '掌握时间（秒级时间戳）',
  `remark` text COMMENT '备注',
  `create_time` bigint NOT NULL COMMENT '创建时间（秒级时间戳）',
  `update_time` bigint NOT NULL COMMENT '更新时间（秒级时间戳）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_question` (`user_id`,`question_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_question_id` (`question_id`),
  KEY `idx_is_mastered` (`is_mastered`),
  KEY `idx_last_wrong_time` (`last_wrong_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户错题本表';

-- 试卷部分（大题）表
CREATE TABLE IF NOT EXISTS `exam_paper_section` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(36) NOT NULL COMMENT '试卷ID',
  `title` varchar(100) NOT NULL COMMENT '部分标题',
  `description` text COMMENT '部分描述',
  `type` varchar(20) NOT NULL COMMENT '题型',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序',
  `score_per_question` decimal(5,2) NOT NULL DEFAULT '1.00' COMMENT '每题分值',
  PRIMARY KEY (`id`),
  KEY `idx_paper_id` (`paper_id`),
  KEY `idx_type` (`type`),
  KEY `idx_sort` (`sort`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='试卷部分（大题）表';
