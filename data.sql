-- --------------------------------------------------------
-- 主机:                           127.0.0.1
-- 服务器版本:                        12.2.2-MariaDB - MariaDB Server
-- 服务器操作系统:                      Win64
-- HeidiSQL 版本:                  12.20.0.7320
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- 导出 itv_all 的数据库结构
CREATE DATABASE IF NOT EXISTS `itv_all` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_ai_ci */;
USE `itv_all`;

-- 导出  表 itv_all.app 结构
CREATE TABLE IF NOT EXISTS `app` (
  `id` varchar(255) NOT NULL,
  `app_name` varchar(100) NOT NULL,
  `app_code` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `app_type` varchar(50) NOT NULL,
  `icon_file_id` varchar(16) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_91b1541858407a7fe28bd5cef6` (`app_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.app_version 结构
CREATE TABLE IF NOT EXISTS `app_version` (
  `id` varchar(255) NOT NULL,
  `app_id` varchar(16) NOT NULL,
  `version` varchar(50) NOT NULL,
  `update_content` text DEFAULT NULL,
  `package_file_id` varchar(16) DEFAULT NULL,
  `access_url` varchar(500) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`),
  KEY `IDX_e8d1e5219def773b333325f886` (`app_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.architecture 结构
CREATE TABLE IF NOT EXISTS `architecture` (
  `id` varchar(255) NOT NULL,
  `name` varchar(100) NOT NULL,
  `parentId` varchar(255) DEFAULT NULL,
  `ownerId` varchar(255) DEFAULT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787149318,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1787149318,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.architecture_user 结构
CREATE TABLE IF NOT EXISTS `architecture_user` (
  `id` varchar(255) NOT NULL,
  `architectureId` varchar(255) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `role` varchar(255) NOT NULL DEFAULT 'member',
  `enabled` varchar(10) NOT NULL DEFAULT 'Y',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787149318,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_flow 结构
CREATE TABLE IF NOT EXISTS `audit_flow` (
  `id` varchar(16) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_system` char(1) NOT NULL DEFAULT 'N',
  `enabled` char(1) NOT NULL DEFAULT 'Y',
  `create_user` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_instance 结构
CREATE TABLE IF NOT EXISTS `audit_instance` (
  `id` varchar(16) NOT NULL,
  `flow_id` varchar(16) NOT NULL,
  `parent_instance_id` varchar(16) DEFAULT NULL,
  `instance_version` int(11) NOT NULL DEFAULT 1,
  `title` varchar(255) NOT NULL,
  `content` text DEFAULT NULL,
  `attachments` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`attachments`)),
  `remark` varchar(500) DEFAULT NULL,
  `applicant_id` varchar(255) NOT NULL,
  `status` tinyint(4) NOT NULL DEFAULT 0,
  `current_node_id` varchar(16) DEFAULT NULL,
  `current_node_order` int(11) NOT NULL DEFAULT 1,
  `start_node_id` varchar(16) DEFAULT NULL,
  `end_node_id` varchar(16) DEFAULT NULL,
  `is_latest` char(1) NOT NULL DEFAULT 'Y',
  `submitted_at` int(10) unsigned DEFAULT NULL,
  `withdrawn_at` int(10) unsigned DEFAULT NULL,
  `abandoned_at` int(10) unsigned DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_flow` (`flow_id`),
  KEY `idx_applicant` (`applicant_id`),
  KEY `idx_latest` (`is_latest`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_node_approver 结构
CREATE TABLE IF NOT EXISTS `audit_node_approver` (
  `id` varchar(16) NOT NULL,
  `node_instance_id` varchar(16) NOT NULL,
  `instance_id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `selected_by` varchar(255) NOT NULL,
  `status` tinyint(4) NOT NULL DEFAULT 0,
  `comment` varchar(500) DEFAULT NULL,
  `attachments` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`attachments`)),
  `audit_time` int(10) unsigned DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_node_instance` (`node_instance_id`),
  KEY `idx_instance` (`instance_id`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_node_instance 结构
CREATE TABLE IF NOT EXISTS `audit_node_instance` (
  `id` varchar(16) NOT NULL,
  `instance_id` varchar(16) NOT NULL,
  `node_template_id` varchar(16) NOT NULL,
  `node_name` varchar(100) NOT NULL,
  `node_order` int(11) NOT NULL,
  `node_type` varchar(20) NOT NULL,
  `strategy` varchar(10) NOT NULL,
  `status` tinyint(4) NOT NULL DEFAULT 0,
  `entered_at` int(10) unsigned DEFAULT NULL,
  `completed_at` int(10) unsigned DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_instance` (`instance_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_node_template 结构
CREATE TABLE IF NOT EXISTS `audit_node_template` (
  `id` varchar(16) NOT NULL,
  `flow_id` varchar(16) NOT NULL,
  `node_name` varchar(100) NOT NULL,
  `node_order` int(11) NOT NULL,
  `node_type` varchar(20) NOT NULL DEFAULT 'APPROVE',
  `strategy` varchar(10) NOT NULL DEFAULT 'ANY',
  `approver_count` int(11) NOT NULL DEFAULT 0,
  `enabled` char(1) NOT NULL DEFAULT 'Y',
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_flow` (`flow_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_notification 结构
CREATE TABLE IF NOT EXISTS `audit_notification` (
  `id` varchar(16) NOT NULL,
  `instance_id` varchar(16) NOT NULL,
  `node_instance_id` varchar(16) DEFAULT NULL,
  `receiver_id` varchar(255) NOT NULL,
  `type` varchar(20) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text DEFAULT NULL,
  `is_read` char(1) NOT NULL DEFAULT 'N',
  `read_time` int(10) unsigned DEFAULT NULL,
  `push_status` tinyint(4) NOT NULL DEFAULT 0,
  `push_time` int(10) unsigned DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_receiver` (`receiver_id`),
  KEY `idx_instance` (`instance_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.audit_withdraw_history 结构
CREATE TABLE IF NOT EXISTS `audit_withdraw_history` (
  `id` varchar(16) NOT NULL,
  `instance_id` varchar(16) NOT NULL,
  `parent_instance_id` varchar(16) DEFAULT NULL,
  `applicant_id` varchar(255) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `current_node_at_withdraw` varchar(16) DEFAULT NULL,
  `withdrawn_at` int(10) unsigned NOT NULL DEFAULT 0,
  `resubmit_at` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_instance` (`instance_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.billing 结构
CREATE TABLE IF NOT EXISTS `billing` (
  `id` varchar(36) NOT NULL,
  `value` decimal(10,2) NOT NULL,
  `platform` varchar(50) NOT NULL,
  `billingType` varchar(50) NOT NULL,
  `billing_category_id` varchar(16) DEFAULT NULL COMMENT '账单分类 billing_category.id（新）',
  `type` varchar(50) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `lat` double DEFAULT NULL,
  `user_id` varchar(255) NOT NULL,
  `billing_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `billing_desc` varchar(500) DEFAULT NULL,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `update_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `member` varchar(50) DEFAULT NULL COMMENT '记账成员',
  PRIMARY KEY (`id`),
  KEY `idx_billing_category_id` (`billing_category_id`),
  KEY `idx_billing_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.billing_category 结构
CREATE TABLE IF NOT EXISTS `billing_category` (
  `id` varchar(16) NOT NULL COMMENT 'nanoid(16)',
  `user_id` varchar(255) DEFAULT NULL COMMENT '归属 user.id；NULL = 系统公共分类',
  `parent_id` varchar(16) DEFAULT NULL COMMENT '父分类 id；NULL = 顶级',
  `name` varchar(100) NOT NULL COMMENT '分类名称（同一归属下唯一）',
  `path` varchar(255) NOT NULL DEFAULT '' COMMENT '祖先链 /id/id，子树前缀查询用',
  `icon` varchar(50) DEFAULT NULL COMMENT '图标（emoji 或类名）',
  `sort` int(11) NOT NULL DEFAULT 0 COMMENT '排序，越小越靠前',
  `enabled` char(1) NOT NULL DEFAULT 'Y' COMMENT 'Y=正常 N=软删除',
  `owner_key` varchar(255) GENERATED ALWAYS AS (if(`enabled` = 'Y',ifnull(`user_id`,'__SYSTEM__'),NULL)) STORED COMMENT '仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字',
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_billing_category_owner_name` (`owner_key`,`name`),
  KEY `idx_billing_category_user` (`user_id`),
  KEY `idx_billing_category_parent` (`parent_id`),
  KEY `idx_billing_category_path` (`path`),
  KEY `idx_billing_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='账单分类（系统公共 + 用户私有，树形）';

-- 数据导出被取消选择。

-- 导出  表 itv_all.blog_article 结构
CREATE TABLE IF NOT EXISTS `blog_article` (
  `id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `topic_id` varchar(16) DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `summary` varchar(500) DEFAULT NULL,
  `content` mediumtext NOT NULL,
  `cover_file_id` varchar(16) DEFAULT NULL,
  `cover_url` varchar(255) DEFAULT NULL COMMENT '封面永久免登录地址（perm-anon）',
  `status` varchar(10) NOT NULL DEFAULT 'draft',
  `view_count` int(11) NOT NULL DEFAULT 0,
  `like_count` int(11) NOT NULL DEFAULT 0,
  `favorite_count` int(11) NOT NULL DEFAULT 0,
  `comment_count` int(11) NOT NULL DEFAULT 0,
  `hot_score` int(11) NOT NULL DEFAULT 0,
  `publish_time` int(10) unsigned DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_article_user` (`user_id`),
  KEY `idx_article_topic` (`topic_id`),
  KEY `idx_article_publish` (`status`,`publish_time`),
  KEY `idx_article_hot` (`status`,`hot_score`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.blog_comment 结构
CREATE TABLE IF NOT EXISTS `blog_comment` (
  `id` varchar(16) NOT NULL,
  `article_id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `like_count` int(11) NOT NULL DEFAULT 0,
  `status` varchar(10) NOT NULL DEFAULT 'normal',
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_comment_article` (`article_id`),
  KEY `idx_comment_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.blog_favorite 结构
CREATE TABLE IF NOT EXISTS `blog_favorite` (
  `id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `article_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fav_user_article` (`user_id`,`article_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.blog_like 结构
CREATE TABLE IF NOT EXISTS `blog_like` (
  `id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `target_type` varchar(10) NOT NULL,
  `target_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_like_user_target` (`user_id`,`target_type`,`target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.blog_topic 结构
CREATE TABLE IF NOT EXISTS `blog_topic` (
  `id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `cover_file_id` varchar(16) DEFAULT NULL,
  `sort` int(11) NOT NULL DEFAULT 0,
  `status` varchar(10) NOT NULL DEFAULT 'published',
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_topic_slug` (`slug`),
  KEY `idx_topic_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.category 结构
CREATE TABLE IF NOT EXISTS `category` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pid` int(11) DEFAULT NULL,
  `label` varchar(100) NOT NULL,
  `value` varchar(100) NOT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL,
  `update_time` int(10) unsigned NOT NULL,
  `path` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_4f0f3ecd39f846b48c0f7596f0` (`value`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_group 结构
CREATE TABLE IF NOT EXISTS `chat_group` (
  `group_name` varchar(100) NOT NULL,
  `avatar` text DEFAULT NULL,
  `owner_id` varchar(32) NOT NULL,
  `announcement` text DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150465,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1787150465,
  `id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_group_member 结构
CREATE TABLE IF NOT EXISTS `chat_group_member` (
  `group_id` varchar(32) NOT NULL,
  `user_id` varchar(32) NOT NULL,
  `role` varchar(10) NOT NULL DEFAULT 'member',
  `nickname` varchar(100) DEFAULT NULL,
  `last_read_time` int(10) unsigned NOT NULL DEFAULT 0,
  `joined_time` int(10) unsigned NOT NULL DEFAULT 1787150465,
  `id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages 结构
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` varchar(36) NOT NULL,
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_0 结构
CREATE TABLE IF NOT EXISTS `chat_messages_0` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_1 结构
CREATE TABLE IF NOT EXISTS `chat_messages_1` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_10 结构
CREATE TABLE IF NOT EXISTS `chat_messages_10` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_11 结构
CREATE TABLE IF NOT EXISTS `chat_messages_11` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_12 结构
CREATE TABLE IF NOT EXISTS `chat_messages_12` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_13 结构
CREATE TABLE IF NOT EXISTS `chat_messages_13` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_14 结构
CREATE TABLE IF NOT EXISTS `chat_messages_14` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_15 结构
CREATE TABLE IF NOT EXISTS `chat_messages_15` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_16 结构
CREATE TABLE IF NOT EXISTS `chat_messages_16` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_17 结构
CREATE TABLE IF NOT EXISTS `chat_messages_17` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_18 结构
CREATE TABLE IF NOT EXISTS `chat_messages_18` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_19 结构
CREATE TABLE IF NOT EXISTS `chat_messages_19` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_2 结构
CREATE TABLE IF NOT EXISTS `chat_messages_2` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_20 结构
CREATE TABLE IF NOT EXISTS `chat_messages_20` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_21 结构
CREATE TABLE IF NOT EXISTS `chat_messages_21` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_22 结构
CREATE TABLE IF NOT EXISTS `chat_messages_22` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_23 结构
CREATE TABLE IF NOT EXISTS `chat_messages_23` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_24 结构
CREATE TABLE IF NOT EXISTS `chat_messages_24` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_25 结构
CREATE TABLE IF NOT EXISTS `chat_messages_25` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_26 结构
CREATE TABLE IF NOT EXISTS `chat_messages_26` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_27 结构
CREATE TABLE IF NOT EXISTS `chat_messages_27` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_28 结构
CREATE TABLE IF NOT EXISTS `chat_messages_28` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_29 结构
CREATE TABLE IF NOT EXISTS `chat_messages_29` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_3 结构
CREATE TABLE IF NOT EXISTS `chat_messages_3` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_30 结构
CREATE TABLE IF NOT EXISTS `chat_messages_30` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_31 结构
CREATE TABLE IF NOT EXISTS `chat_messages_31` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_32 结构
CREATE TABLE IF NOT EXISTS `chat_messages_32` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_33 结构
CREATE TABLE IF NOT EXISTS `chat_messages_33` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_34 结构
CREATE TABLE IF NOT EXISTS `chat_messages_34` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_35 结构
CREATE TABLE IF NOT EXISTS `chat_messages_35` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_36 结构
CREATE TABLE IF NOT EXISTS `chat_messages_36` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_37 结构
CREATE TABLE IF NOT EXISTS `chat_messages_37` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_38 结构
CREATE TABLE IF NOT EXISTS `chat_messages_38` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_39 结构
CREATE TABLE IF NOT EXISTS `chat_messages_39` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_4 结构
CREATE TABLE IF NOT EXISTS `chat_messages_4` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_40 结构
CREATE TABLE IF NOT EXISTS `chat_messages_40` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_41 结构
CREATE TABLE IF NOT EXISTS `chat_messages_41` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_42 结构
CREATE TABLE IF NOT EXISTS `chat_messages_42` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_43 结构
CREATE TABLE IF NOT EXISTS `chat_messages_43` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_44 结构
CREATE TABLE IF NOT EXISTS `chat_messages_44` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_45 结构
CREATE TABLE IF NOT EXISTS `chat_messages_45` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_46 结构
CREATE TABLE IF NOT EXISTS `chat_messages_46` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_47 结构
CREATE TABLE IF NOT EXISTS `chat_messages_47` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_48 结构
CREATE TABLE IF NOT EXISTS `chat_messages_48` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_49 结构
CREATE TABLE IF NOT EXISTS `chat_messages_49` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_5 结构
CREATE TABLE IF NOT EXISTS `chat_messages_5` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_50 结构
CREATE TABLE IF NOT EXISTS `chat_messages_50` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_51 结构
CREATE TABLE IF NOT EXISTS `chat_messages_51` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_52 结构
CREATE TABLE IF NOT EXISTS `chat_messages_52` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_53 结构
CREATE TABLE IF NOT EXISTS `chat_messages_53` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_54 结构
CREATE TABLE IF NOT EXISTS `chat_messages_54` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_55 结构
CREATE TABLE IF NOT EXISTS `chat_messages_55` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_56 结构
CREATE TABLE IF NOT EXISTS `chat_messages_56` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_57 结构
CREATE TABLE IF NOT EXISTS `chat_messages_57` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_58 结构
CREATE TABLE IF NOT EXISTS `chat_messages_58` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_59 结构
CREATE TABLE IF NOT EXISTS `chat_messages_59` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_6 结构
CREATE TABLE IF NOT EXISTS `chat_messages_6` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_60 结构
CREATE TABLE IF NOT EXISTS `chat_messages_60` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_61 结构
CREATE TABLE IF NOT EXISTS `chat_messages_61` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_62 结构
CREATE TABLE IF NOT EXISTS `chat_messages_62` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_63 结构
CREATE TABLE IF NOT EXISTS `chat_messages_63` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_7 结构
CREATE TABLE IF NOT EXISTS `chat_messages_7` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_8 结构
CREATE TABLE IF NOT EXISTS `chat_messages_8` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.chat_messages_9 结构
CREATE TABLE IF NOT EXISTS `chat_messages_9` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `sender` varchar(255) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `receiver` varchar(255) NOT NULL,
  `receiver_name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(4) NOT NULL DEFAULT 0,
  `message_type` varchar(255) NOT NULL DEFAULT 'NORMAL',
  `create_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1784340524,
  `audio_url` varchar(500) DEFAULT NULL,
  `duration` int(11) DEFAULT NULL,
  `chat_type` varchar(10) NOT NULL DEFAULT 'SINGLE',
  `group_id` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.employee 结构
CREATE TABLE IF NOT EXISTS `employee` (
  `user_id` varchar(255) NOT NULL COMMENT '用户ID（主键，关联 user.id）',
  `employee_no` varchar(32) NOT NULL COMMENT '工号',
  `entry_date` date NOT NULL COMMENT '入职日期',
  `resign_date` date DEFAULT NULL COMMENT '离职日期',
  `position_code` varchar(50) DEFAULT NULL COMMENT '岗位编码（POSITION 快码）',
  `position_level_code` varchar(50) DEFAULT NULL COMMENT '职级编码（POSITION_LEVEL 快码）',
  `status` varchar(20) NOT NULL DEFAULT 'probation' COMMENT '状态：probation/active/resigned',
  `architecture_id` varchar(255) DEFAULT NULL COMMENT '架构节点ID（关联 architecture.id）',
  `supervisor_id` varchar(255) DEFAULT NULL COMMENT '直属上级（指向 employee.user_id）',
  `work_phone` varchar(20) DEFAULT NULL COMMENT '工作电话',
  `work_email` varchar(100) DEFAULT NULL COMMENT '工作邮箱',
  `bank_card_no` varchar(255) DEFAULT NULL COMMENT '银行卡号（AES-256-GCM 加密）',
  `bank_name` varchar(100) DEFAULT NULL COMMENT '开户银行',
  `bank_branch` varchar(200) DEFAULT NULL COMMENT '开户支行',
  `bank_account_name` varchar(100) DEFAULT NULL COMMENT '开户姓名',
  `bank_province` varchar(50) DEFAULT NULL COMMENT '开户省份',
  `bank_city` varchar(50) DEFAULT NULL COMMENT '开户城市',
  `bank_swift_code` varchar(20) DEFAULT NULL COMMENT 'SWIFT代码',
  `emergency_contact` varchar(100) DEFAULT NULL COMMENT '紧急联系人',
  `emergency_phone` varchar(20) DEFAULT NULL COMMENT '紧急联系电话',
  `emergency_relation` varchar(50) DEFAULT NULL COMMENT '紧急联系人关系',
  `gmt_create` datetime(3) NOT NULL DEFAULT current_timestamp(3) COMMENT '创建时间',
  `gmt_modified` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3) COMMENT '修改时间',
  `creator` varchar(255) DEFAULT NULL COMMENT '创建人ID',
  `modifier` varchar(255) DEFAULT NULL COMMENT '修改人ID',
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  `version` int(11) NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
  `ext` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT '扩展字段' CHECK (json_valid(`ext`)),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_employee_no` (`employee_no`),
  KEY `idx_architecture_id` (`architecture_id`),
  KEY `idx_supervisor_id` (`supervisor_id`),
  KEY `idx_status` (`status`),
  KEY `idx_entry_date` (`entry_date`),
  KEY `idx_gmt_modified` (`gmt_modified`),
  KEY `idx_is_deleted` (`is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='员工表';

-- 数据导出被取消选择。

-- 导出  表 itv_all.employee_attachment 结构
CREATE TABLE IF NOT EXISTS `employee_attachment` (
  `id` varchar(32) NOT NULL COMMENT '附件ID（nanoid）',
  `user_id` varchar(255) NOT NULL COMMENT '关联 employee.user_id',
  `category` varchar(50) NOT NULL COMMENT '分类：id_card/education/contract/photo/resume/social_security/bank_card/health_report/offer/others',
  `category_label` varchar(50) DEFAULT NULL COMMENT '分类显示名',
  `file_id` varchar(255) NOT NULL COMMENT '关联 file_record.id',
  `file_name` varchar(255) NOT NULL COMMENT '原始文件名',
  `file_size` int(10) unsigned NOT NULL COMMENT '文件大小(字节)',
  `mime_type` varchar(100) DEFAULT NULL COMMENT 'MIME类型',
  `description` varchar(500) DEFAULT NULL COMMENT '备注',
  `is_required` tinyint(1) NOT NULL DEFAULT 0 COMMENT '是否必填',
  `sort_order` int(11) NOT NULL DEFAULT 0 COMMENT '排序',
  `gmt_create` datetime(3) NOT NULL DEFAULT current_timestamp(3) COMMENT '创建时间',
  `gmt_modified` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3) COMMENT '修改时间',
  `creator` varchar(255) DEFAULT NULL COMMENT '创建人ID',
  `modifier` varchar(255) DEFAULT NULL COMMENT '修改人ID',
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_category` (`category`),
  KEY `idx_is_deleted` (`is_deleted`),
  CONSTRAINT `fk_employee_attachment_user` FOREIGN KEY (`user_id`) REFERENCES `employee` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='员工附件表';

-- 数据导出被取消选择。

-- 导出  表 itv_all.employee_log 结构
CREATE TABLE IF NOT EXISTS `employee_log` (
  `id` varchar(32) NOT NULL COMMENT '日志ID（nanoid）',
  `user_id` varchar(255) NOT NULL COMMENT '员工用户ID',
  `operator_id` varchar(255) NOT NULL COMMENT '操作用户ID',
  `action` varchar(50) NOT NULL COMMENT '操作类型：create/update/delete/resign/restore/attachment_upload/attachment_delete',
  `action_label` varchar(50) DEFAULT NULL COMMENT '操作显示名',
  `before_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT '修改前数据' CHECK (json_valid(`before_data`)),
  `after_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT '修改后数据' CHECK (json_valid(`after_data`)),
  `remark` varchar(500) DEFAULT NULL COMMENT '备注',
  `ip_address` varchar(50) DEFAULT NULL COMMENT '操作IP',
  `user_agent` varchar(255) DEFAULT NULL COMMENT '设备信息',
  `gmt_create` datetime(3) NOT NULL DEFAULT current_timestamp(3) COMMENT '创建时间',
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_operator_id` (`operator_id`),
  KEY `idx_action` (`action`),
  KEY `idx_gmt_create` (`gmt_create`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='员工操作日志表';

-- 数据导出被取消选择。

-- 导出  表 itv_all.family 结构
CREATE TABLE IF NOT EXISTS `family` (
  `id` varchar(255) NOT NULL,
  `family_name` varchar(100) NOT NULL,
  `ownerId` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  PRIMARY KEY (`id`),
  KEY `FK_5dc3f0d6fc1d54fd5ca70fca5bf` (`ownerId`),
  CONSTRAINT `FK_5dc3f0d6fc1d54fd5ca70fca5bf` FOREIGN KEY (`ownerId`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.family_member 结构
CREATE TABLE IF NOT EXISTS `family_member` (
  `id` varchar(255) NOT NULL,
  `familyId` varchar(255) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `status` int(11) NOT NULL DEFAULT 0,
  `role` varchar(255) NOT NULL DEFAULT 'member',
  `enabled` varchar(10) NOT NULL DEFAULT 'Y',
  `desc` varchar(255) DEFAULT NULL,
  `applied_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `approved_time` int(10) unsigned DEFAULT NULL,
  `rejected_time` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_6ebf3587c2490a15a8a522ab493` (`familyId`),
  KEY `FK_3562f33f65550c291c984f6f116` (`userId`),
  CONSTRAINT `FK_3562f33f65550c291c984f6f116` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_6ebf3587c2490a15a8a522ab493` FOREIGN KEY (`familyId`) REFERENCES `family` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.file_access_token 结构
CREATE TABLE IF NOT EXISTS `file_access_token` (
  `id` varchar(255) NOT NULL,
  `file_id` varchar(16) NOT NULL,
  `type` char(12) DEFAULT NULL COMMENT '地址类型: perm-anon/perm-auth/temp-auth/temp-anon; NULL=旧2h临时地址',
  `expire_at` int(10) unsigned NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.file_record 结构
CREATE TABLE IF NOT EXISTS `file_record` (
  `id` varchar(255) NOT NULL,
  `original_name` varchar(255) NOT NULL,
  `storage_name` varchar(255) NOT NULL,
  `storage_path` varchar(500) NOT NULL,
  `mime_type` varchar(100) NOT NULL,
  `size` int(10) unsigned NOT NULL,
  `access_count` int(10) unsigned NOT NULL DEFAULT 0,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.file_temp 结构
CREATE TABLE IF NOT EXISTS `file_temp` (
  `id` varchar(255) NOT NULL,
  `original_name` varchar(255) NOT NULL,
  `storage_name` varchar(255) NOT NULL,
  `storage_path` varchar(500) NOT NULL,
  `mime_type` varchar(100) NOT NULL,
  `size` int(10) unsigned NOT NULL,
  `access_count` int(10) unsigned NOT NULL DEFAULT 0 COMMENT '访问次数（每次被实际访问+1）',
  `permanent_intent` char(1) NOT NULL,
  `expire_at` int(10) unsigned NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.quick_code 结构
CREATE TABLE IF NOT EXISTS `quick_code` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pid` int(11) DEFAULT NULL,
  `label` varchar(100) NOT NULL,
  `value` varchar(100) NOT NULL,
  `path` varchar(255) DEFAULT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL,
  `update_time` int(10) unsigned NOT NULL,
  `group_code` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_a69fdd371cac15da9dfb32ca57` (`value`)
) ENGINE=InnoDB AUTO_INCREMENT=60 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.quick_code_group 结构
CREATE TABLE IF NOT EXISTS `quick_code_group` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `group_label` varchar(100) NOT NULL,
  `group_value` varchar(100) NOT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL,
  `update_time` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_7b08450bfbe8cc7e8ced4c3b22` (`group_value`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.resource 结构
CREATE TABLE IF NOT EXISTS `resource` (
  `id` varchar(255) NOT NULL,
  `pid` varchar(16) DEFAULT NULL,
  `resource_name` varchar(100) NOT NULL,
  `resource_code` varchar(100) DEFAULT NULL,
  `resource_path` varchar(255) DEFAULT NULL,
  `type` enum('MENU','PAGE','ELEMENT') NOT NULL,
  `resource_type` text NOT NULL,
  `system` varchar(50) NOT NULL,
  `icon` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned DEFAULT 1786054604,
  `sort` int(10) unsigned NOT NULL DEFAULT 1,
  `update_time` int(10) unsigned DEFAULT NULL,
  `create_user` varchar(100) DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  `extend` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`extend`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.resource_module 结构
CREATE TABLE IF NOT EXISTS `resource_module` (
  `id` varchar(16) NOT NULL,
  `name` varchar(100) NOT NULL,
  `system` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL DEFAULT 0,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.role 结构
CREATE TABLE IF NOT EXISTS `role` (
  `id` varchar(255) NOT NULL,
  `role_name` varchar(100) NOT NULL,
  `system` varchar(50) NOT NULL,
  `role_type` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  `create_user` varchar(100) DEFAULT NULL,
  `update_time` int(10) unsigned DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  PRIMARY KEY (`id`),
  KEY `FK_2ed7bba61ca83a39c63c236a49a` (`create_user`),
  CONSTRAINT `FK_2ed7bba61ca83a39c63c236a49a` FOREIGN KEY (`create_user`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.role_api_permission 结构
CREATE TABLE IF NOT EXISTS `role_api_permission` (
  `role_id` varchar(64) NOT NULL COMMENT '角色ID',
  `permission_code` varchar(100) NOT NULL COMMENT '接口权限码（与 @RequirePermission 一致）',
  `create_time` int(10) unsigned DEFAULT NULL COMMENT '授权时间',
  `create_user` varchar(100) DEFAULT NULL COMMENT '授权人ID',
  PRIMARY KEY (`role_id`,`permission_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='角色接口权限绑定（独立于菜单资源授权）';

-- 数据导出被取消选择。

-- 导出  表 itv_all.role_resource 结构
CREATE TABLE IF NOT EXISTS `role_resource` (
  `id` varchar(255) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `resource_ids` text NOT NULL,
  `element_ids` text NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150466,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.user 结构
CREATE TABLE IF NOT EXISTS `user` (
  `id` varchar(255) NOT NULL,
  `user_code` char(50) NOT NULL,
  `mobile` char(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1787150464,
  `pwd` text NOT NULL,
  `enabled` char(1) NOT NULL DEFAULT 'Y',
  `avatar` text DEFAULT NULL,
  `name` varchar(100) DEFAULT NULL,
  `nickname` varchar(100) DEFAULT NULL,
  `app_refresh_token` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_fe0500a8745daeb0ea476dc731` (`user_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.user_info 结构
CREATE TABLE IF NOT EXISTS `user_info` (
  `user_code` char(50) NOT NULL,
  `id` varchar(36) NOT NULL,
  `user_phone` char(16) DEFAULT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `user_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_0f8c7d7171d9c41ec9b29dd178` (`user_code`),
  UNIQUE KEY `IDX_59c55ac40f267d450246040899` (`user_id`),
  UNIQUE KEY `REL_59c55ac40f267d450246040899` (`user_id`),
  CONSTRAINT `FK_59c55ac40f267d450246040899e` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.user_role 结构
CREATE TABLE IF NOT EXISTS `user_role` (
  `id` varchar(255) NOT NULL,
  `user_id` varchar(100) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150466,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.user_wrong_question 结构
CREATE TABLE IF NOT EXISTS `user_wrong_question` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `question_id` varchar(255) NOT NULL,
  `record_id` varchar(255) DEFAULT NULL,
  `userAnswer` text DEFAULT NULL,
  `correctAnswer` text DEFAULT NULL,
  `wrong_count` int(11) NOT NULL DEFAULT 1,
  `last_wrong_time` bigint(20) NOT NULL,
  `is_mastered` tinyint(4) NOT NULL DEFAULT 0,
  `mastered_time` bigint(20) DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_00e3e4032dc7851525bced73dc` (`user_id`,`question_id`),
  KEY `FK_b3bec37bb506a5be002023c0327` (`question_id`),
  KEY `FK_c171c606c65b8c90a0c57a4fd65` (`record_id`),
  CONSTRAINT `FK_b3bec37bb506a5be002023c0327` FOREIGN KEY (`question_id`) REFERENCES `question` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_c171c606c65b8c90a0c57a4fd65` FOREIGN KEY (`record_id`) REFERENCES `exam_record` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
