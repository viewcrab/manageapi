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

-- 正在导出表  itv_all.app 的数据：~4 rows (大约)
INSERT IGNORE INTO `app` (`id`, `app_name`, `app_code`, `description`, `app_type`, `icon_file_id`, `enabled`, `create_time`, `update_time`) VALUES
	('grHkR242Zg63lMbv', '子库转移', 'inv2', NULL, 'h5', NULL, 'N', 1785599297, 1785599310),
	('StFC4aoZkpCtPIs5', '我的帐单', 'billing', '我的帐单', 'mini_program', 'U4d31MvModOZ90VW', 'Y', 1788184933, 1788187584),
	('TBqKCtwq12yIwxea', '办公助手', 'inv', '办公助手办公助手办公助手办公助手', 'mini_program', '_2UqyESy8GYf5g96', 'N', 1785596849, 1788179499),
	('Une25fGE4g-xhKAP', '子库转移', '342', '3212312 3', 'app', 'e3VwrafnAyc7doa7', 'N', 1785599329, 1788179501);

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

-- 正在导出表  itv_all.app_version 的数据：~4 rows (大约)
INSERT IGNORE INTO `app_version` (`id`, `app_id`, `version`, `update_content`, `package_file_id`, `access_url`, `enabled`, `create_time`, `update_time`) VALUES
	('_J51ioFoHDWV66I0', 'StFC4aoZkpCtPIs5', '2', NULL, 'UbSmnh-BgeCdTi-9', '', 'Y', 1788187258, 1788187265),
	('JYq1_gNkxKG8fAi4', 'StFC4aoZkpCtPIs5', '1', '新应用', 'VUsaP1SRMlof7Hzp', NULL, 'Y', 1788185006, 1788185006),
	('R4W-jcU7F_HQKnWQ', 'TBqKCtwq12yIwxea', '1', '更新bug', 'H_-jbEa8AlYyLJQZ', NULL, 'Y', 1785598232, 1785662451),
	('U7c9PepkwS1Hy5xB', 'Une25fGE4g-xhKAP', '1', '百度', NULL, 'https://www.baidu.com', 'Y', 1785662124, 1785662124);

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

-- 正在导出表  itv_all.architecture 的数据：~2 rows (大约)
INSERT IGNORE INTO `architecture` (`id`, `name`, `parentId`, `ownerId`, `avatar`, `desc`, `create_time`, `update_time`) VALUES
	('cYW985wN71Ql2vkb', '集团', NULL, NULL, '', '', 1787149318, 1787149318),
	('PndM-RKv8H2sQwmv', '总部', 'cYW985wN71Ql2vkb', NULL, '', '', 1787149318, 1787149318);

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

-- 正在导出表  itv_all.architecture_user 的数据：~6 rows (大约)
INSERT IGNORE INTO `architecture_user` (`id`, `architectureId`, `userId`, `role`, `enabled`, `create_time`) VALUES
	('-pKpWkMC8PgenGb3', 'cYW985wN71Ql2vkb', 'annod', 'member', 'Y', 1787149318),
	('4EUky3PWYy-ZERjp', 'PndM-RKv8H2sQwmv', 'cX8zZaAsSdDfFgGh', 'member', 'Y', 1787149318),
	('E7CiurGz8NXu0R6J', 'PndM-RKv8H2sQwmv', 'bV6cCxXzZaAsSdDf', 'member', 'Y', 1787149318),
	('E7F2jTexGMDfR9Mw', 'PndM-RKv8H2sQwmv', 'cV2bNnMmLlKkJjHh', 'member', 'Y', 1787149318),
	('xJ9RJ4UqF7SQn85_', 'PndM-RKv8H2sQwmv', 'fM0aKpL9QwErTyUi', 'member', 'Y', 1787149318),
	('yrWTf0sGIsX1BMND', 'PndM-RKv8H2sQwmv', '69aPXEG5d6IH3_2m', 'member', 'Y', 1787149318),
	('zlr2qqlELiu2zdyZ', 'PndM-RKv8H2sQwmv', 'annod', 'member', 'Y', 1787149318);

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

-- 正在导出表  itv_all.audit_flow 的数据：~1 rows (大约)
INSERT IGNORE INTO `audit_flow` (`id`, `name`, `description`, `is_system`, `enabled`, `create_user`, `create_time`, `update_time`) VALUES
	('TooKSxu0UUepKIb4', '大模板', '大模板', 'N', 'Y', 'annod', 1787315096, 1787315096);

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

-- 正在导出表  itv_all.audit_instance 的数据：~5 rows (大约)
INSERT IGNORE INTO `audit_instance` (`id`, `flow_id`, `parent_instance_id`, `instance_version`, `title`, `content`, `attachments`, `remark`, `applicant_id`, `status`, `current_node_id`, `current_node_order`, `start_node_id`, `end_node_id`, `is_latest`, `submitted_at`, `withdrawn_at`, `abandoned_at`, `create_time`, `update_time`) VALUES
	('9moxy5ZnqIlDzb3p', 'TooKSxu0UUepKIb4', 'xQ-Cg6bq1HMwVPWO', 3, '你想干什么（重新编辑）', '这是重新提交的编辑内容，验证 resubmit 支持编辑。', '[]', '重新提交备注', 'annod', 2, 'XkUgBznP94xidKv-', 2, '8tah3rlCvyXv4wCG', NULL, 'Y', 1787319590, NULL, NULL, 1787319590, 1787319590),
	('KHYXoOCX7C-wVUFZ', 'TooKSxu0UUepKIb4', NULL, 1, '你想干什么', '撒大声地棋', '[]', NULL, 'annod', 7, 'BBWc-8bbxkZqX0XF', 1, 'BBWc-8bbxkZqX0XF', NULL, 'N', 1787317038, 1787317293, NULL, 1787317038, 1787317916),
	('M6WoBp8JFN5Y01Qs', 'TooKSxu0UUepKIb4', NULL, 1, '我要跑路', '我要跑路', '["F6QLd-8s3RUahIoQ"]', NULL, 'annod', 6, NULL, 1, NULL, NULL, 'Y', NULL, NULL, 1787317085, 1787316281, 1787317085),
	('tlEw5AMeNYUASzZt', 'TooKSxu0UUepKIb4', NULL, 1, '我要跑路', '我要跑路', '["F6QLd-8s3RUahIoQ"]', NULL, 'annod', 6, NULL, 1, NULL, NULL, 'Y', NULL, NULL, 1787317091, 1787316554, 1787317091),
	('xQ-Cg6bq1HMwVPWO', 'TooKSxu0UUepKIb4', 'KHYXoOCX7C-wVUFZ', 2, '你想干什么（重新编辑）', '这是重新提交的编辑内容，验证 resubmit 支持编辑。', '[]', '重新提交备注', 'annod', 7, 'uyAni1_7Fi97q6Ci', 1, 'uyAni1_7Fi97q6Ci', NULL, 'N', 1787317916, 1787318014, NULL, 1787317916, 1787319590);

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

-- 正在导出表  itv_all.audit_node_approver 的数据：~6 rows (大约)
INSERT IGNORE INTO `audit_node_approver` (`id`, `node_instance_id`, `instance_id`, `user_id`, `selected_by`, `status`, `comment`, `attachments`, `audit_time`, `create_time`) VALUES
	('cJWa5QiVqn86xPTN', '2r-FtzcFq9GkdItH', 'xQ-Cg6bq1HMwVPWO', 'aS5dFgH8JjKlZxCv', 'annod', 0, NULL, NULL, NULL, 1787317916),
	('JYSxUhy_DYRwasWg', '8tah3rlCvyXv4wCG', '9moxy5ZnqIlDzb3p', '9fFBlumdne3OonzX', 'annod', 1, '通过', '[]', 1787322457, 1787319590),
	('li0sG4bcFGvDdDaV', 'BBWc-8bbxkZqX0XF', 'KHYXoOCX7C-wVUFZ', '69aPXEG5d6IH3_2m', 'annod', 0, NULL, NULL, NULL, 1787317038),
	('TZehtOCGIG0xFRev', 'XkUgBznP94xidKv-', '9moxy5ZnqIlDzb3p', 'aS5dFgH8JjKlZxCv', 'annod', 0, NULL, NULL, NULL, 1787319590),
	('UJg_yIGWxSIWNdQj', 'BBWc-8bbxkZqX0XF', 'KHYXoOCX7C-wVUFZ', '9fFBlumdne3OonzX', 'annod', 0, NULL, NULL, NULL, 1787317038),
	('vKc30gcR6V5vufk6', 'uyAni1_7Fi97q6Ci', 'xQ-Cg6bq1HMwVPWO', '69aPXEG5d6IH3_2m', 'annod', 0, NULL, NULL, NULL, 1787317916);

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

-- 正在导出表  itv_all.audit_node_instance 的数据：~10 rows (大约)
INSERT IGNORE INTO `audit_node_instance` (`id`, `instance_id`, `node_template_id`, `node_name`, `node_order`, `node_type`, `strategy`, `status`, `entered_at`, `completed_at`, `create_time`, `update_time`) VALUES
	('2r-FtzcFq9GkdItH', 'xQ-Cg6bq1HMwVPWO', '5mjtoAtQQZ3Uz8_0', '总经理', 2, 'APPROVE', 'ALL', 0, NULL, NULL, 1787317916, 1787317916),
	('7yaUIJ1dWGSBqXiO', 'KHYXoOCX7C-wVUFZ', 'plivWEsMIHTw0oV7', '结束', 1000, 'END', 'ANY', 0, NULL, NULL, 1787317038, 1787317038),
	('8tah3rlCvyXv4wCG', '9moxy5ZnqIlDzb3p', 'ieuBEOpnK4BXGMP7', '部门经理', 1, 'APPROVE', 'ANY', 2, 1787319590, 1787322457, 1787319590, 1787319590),
	('8zWTUaMiJnZrnDHz', '9moxy5ZnqIlDzb3p', 'plivWEsMIHTw0oV7', '结束', 1001, 'END', 'ANY', 0, NULL, NULL, 1787319590, 1787319590),
	('BBWc-8bbxkZqX0XF', 'KHYXoOCX7C-wVUFZ', 'ieuBEOpnK4BXGMP7', '部门经理', 1, 'APPROVE', 'ANY', 1, 1787317039, NULL, 1787317038, 1787317038),
	('chxNz49Rzadv4-bY', 'KHYXoOCX7C-wVUFZ', 'wSDaw9H23LB_8aKP', '开始', 0, 'START', 'ANY', 0, NULL, NULL, 1787317038, 1787317038),
	('fSmuUMA3Jr2MO_yc', 'xQ-Cg6bq1HMwVPWO', 'wSDaw9H23LB_8aKP', '开始', 0, 'START', 'ANY', 0, NULL, NULL, 1787317916, 1787317916),
	('Q7JOCFOP4FgmTOyN', 'xQ-Cg6bq1HMwVPWO', 'plivWEsMIHTw0oV7', '结束', 1001, 'END', 'ANY', 0, NULL, NULL, 1787317916, 1787317916),
	('un3KfrvRwziZdGfj', '9moxy5ZnqIlDzb3p', 'wSDaw9H23LB_8aKP', '开始', 0, 'START', 'ANY', 0, NULL, NULL, 1787319590, 1787319590),
	('uyAni1_7Fi97q6Ci', 'xQ-Cg6bq1HMwVPWO', 'ieuBEOpnK4BXGMP7', '部门经理', 1, 'APPROVE', 'ANY', 1, 1787317916, NULL, 1787317916, 1787317916),
	('XkUgBznP94xidKv-', '9moxy5ZnqIlDzb3p', '5mjtoAtQQZ3Uz8_0', '总经理', 2, 'APPROVE', 'ALL', 1, 1787322457, NULL, 1787319590, 1787319590);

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

-- 正在导出表  itv_all.audit_node_template 的数据：~5 rows (大约)
INSERT IGNORE INTO `audit_node_template` (`id`, `flow_id`, `node_name`, `node_order`, `node_type`, `strategy`, `approver_count`, `enabled`, `create_time`, `update_time`) VALUES
	('5mjtoAtQQZ3Uz8_0', 'TooKSxu0UUepKIb4', '总经理', 2, 'APPROVE', 'ALL', 0, 'Y', 1787317789, 1787317822),
	('ieuBEOpnK4BXGMP7', 'TooKSxu0UUepKIb4', '部门经理', 1, 'APPROVE', 'ANY', 0, 'Y', 1787315132, 1787317801),
	('n4F1fKn6IWGnBjDA', 'TooKSxu0UUepKIb4', '最后', 3, 'APPROVE', 'ANY', 0, 'Y', 1787322514, 1787322514),
	('plivWEsMIHTw0oV7', 'TooKSxu0UUepKIb4', '结束', 1002, 'END', 'ANY', 0, 'Y', 1787315096, 1787315096),
	('wSDaw9H23LB_8aKP', 'TooKSxu0UUepKIb4', '开始', 0, 'START', 'ANY', 0, 'Y', 1787315096, 1787315096);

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

-- 正在导出表  itv_all.audit_notification 的数据：~5 rows (大约)
INSERT IGNORE INTO `audit_notification` (`id`, `instance_id`, `node_instance_id`, `receiver_id`, `type`, `title`, `content`, `is_read`, `read_time`, `push_status`, `push_time`, `create_time`) VALUES
	('-Y-Ia3feR2JDmZ6g', '9moxy5ZnqIlDzb3p', '8tah3rlCvyXv4wCG', '9fFBlumdne3OonzX', 'TO_AUDIT', '新的审核任务', '您有新的审核任务："你想干什么（重新编辑）"', 'Y', 1787321804, 1, 1787319590, 1787319590),
	('7tHINtKsdoTR01z8', 'KHYXoOCX7C-wVUFZ', 'BBWc-8bbxkZqX0XF', '69aPXEG5d6IH3_2m', 'TO_AUDIT', '新的审核任务', '您有新的审核任务："你想干什么"', 'N', NULL, 1, 1787317039, 1787317039),
	('N5OEIMc8LGHuGNMU', '9moxy5ZnqIlDzb3p', 'XkUgBznP94xidKv-', 'aS5dFgH8JjKlZxCv', 'TO_AUDIT', '新的审核任务', '您有新的审核任务："你想干什么（重新编辑）"', 'N', NULL, 1, 1787322457, 1787322457),
	('PPcHkWus5vGFRdh3', 'KHYXoOCX7C-wVUFZ', 'BBWc-8bbxkZqX0XF', '9fFBlumdne3OonzX', 'TO_AUDIT', '新的审核任务', '您有新的审核任务："你想干什么"', 'Y', 1787321832, 1, 1787317039, 1787317039),
	('sb2k9LRtc-5uB76s', 'xQ-Cg6bq1HMwVPWO', 'uyAni1_7Fi97q6Ci', '69aPXEG5d6IH3_2m', 'TO_AUDIT', '新的审核任务', '您有新的审核任务："你想干什么（重新编辑）"', 'N', NULL, 1, 1787317916, 1787317916);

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

-- 正在导出表  itv_all.audit_withdraw_history 的数据：~2 rows (大约)
INSERT IGNORE INTO `audit_withdraw_history` (`id`, `instance_id`, `parent_instance_id`, `applicant_id`, `reason`, `current_node_at_withdraw`, `withdrawn_at`, `resubmit_at`) VALUES
	('NJY8-kT93fpRZ0AS', 'KHYXoOCX7C-wVUFZ', 'xQ-Cg6bq1HMwVPWO', 'annod', '', 'BBWc-8bbxkZqX0XF', 1787317293, 1787317916),
	('PDCxY8jympWkJtwA', 'xQ-Cg6bq1HMwVPWO', '9moxy5ZnqIlDzb3p', 'annod', '我要重新搞', 'uyAni1_7Fi97q6Ci', 1787318014, 1787319590);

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

-- 正在导出表  itv_all.billing 的数据：~15 rows (大约)
INSERT IGNORE INTO `billing` (`id`, `value`, `platform`, `billingType`, `billing_category_id`, `type`, `address`, `lng`, `lat`, `user_id`, `billing_time`, `billing_desc`, `enabled`, `update_time`, `member`) VALUES
	('471369a6-d593-4988-b97c-756751c0f06a', 20.60, '', '', NULL, 'OUTPUT', NULL, NULL, NULL, 'annod', 1789907171, '', 'Y', 1787150464, NULL),
	('50c9f9c3-de58-417f-815a-9d1b6b55ad34', 12.20, 'taobao', 'LEARN', 'bc8640cb1581c2ae', 'OUTPUT', NULL, NULL, NULL, 'annod', 1786023030, NULL, 'Y', 1770954630, NULL),
	('5382e246-467e-449c-a7ff-4f55d5f252c8', 16.80, 'jd', '购物', 'bc32c3a89ac80270', 'OUTPUT', NULL, NULL, NULL, 'annod', 1786550400, NULL, 'Y', 1786055125, NULL),
	('59ccc213-3452-4724-ae6d-d954974ab08d', 100.05, 'taobao', '餐饮', 'bc2a0ad6ff433ec7', 'INPUT', NULL, NULL, NULL, 'annod', 1785859200, NULL, 'Y', 1786055125, NULL),
	('9ea101ac-edb6-40ef-90c3-427f594e300d', 15.10, 'jd', 'DOCTOR', 'bc2fbcd878905dbc', 'INPUT', NULL, NULL, NULL, 'annod', 1786377600, NULL, 'Y', 1786055125, NULL),
	('a7e775d9-60fe-4340-ba83-b3fc82b576c3', 10.00, '', '', NULL, 'OUTPUT', NULL, NULL, NULL, 'annod', 1789303237, '', 'Y', 1787150464, '本人'),
	('a86447b1-e1ae-4e15-93b7-6081697e7332', 200.00, 'jd', 'LEARN', 'bc8640cb1581c2ae', 'OUTPUT', NULL, NULL, NULL, 'annod', 1786291200, NULL, 'Y', 1786111005, NULL),
	('b0787932-dbe6-458a-8149-f4aed1b1de2d', 100.12, '1688', 'DOCTOR', 'bc2fbcd878905dbc', 'OUTPUT', '10101', NULL, NULL, 'annod', 1783267200, NULL, 'Y', 1786243070, NULL),
	('ba780e93-2b58-443c-a4f0-7928c26d3ba8', 1.00, 'jd', '', 'uW8vh4pxdxn5gvIp', 'OUTPUT', NULL, NULL, NULL, 'annod', 1795449600, NULL, 'Y', 1787150464, NULL),
	('becf650a-01ba-4064-b455-b184d322ac29', 50.20, 'jd', 'DOCTOR', 'bc2fbcd878905dbc', 'OUTPUT', NULL, NULL, NULL, 'annod', 1769961600, NULL, 'Y', 1786109155, NULL),
	('c3f7161a-26c7-4dec-9ee7-340c55a95310', 12.50, '', '', NULL, 'OUTPUT', NULL, NULL, NULL, 'aS5dFgH8JjKlZxCv', 1789816824, '越权', 'Y', 1787150464, NULL),
	('c75c035b-59bd-4e26-9295-d9c9b990be66', 100.00, 'jd', '餐饮', 'bc2a0ad6ff433ec7', 'OUTPUT', NULL, NULL, NULL, 'annod', 1785945600, NULL, 'Y', 1786055125, NULL),
	('e26cc0c8-528d-456a-bf27-02d2717fb102', 16000.00, 'jd', 'LEARN', 'bc8640cb1581c2ae', 'INPUT', NULL, NULL, NULL, 'annod', 1786059629, '工资', 'N', 1771077664, NULL),
	('e410b3a4-cced-42a2-a2c4-0d938e35f35b', 45.00, '', '', 'bc2fbcd878905dbc', 'OUTPUT', NULL, NULL, NULL, 'annod', 1789820819, '', 'Y', 1787150464, NULL),
	('f0c1b5a1-5ef2-49aa-b95d-b50cc150a4ce', 20.00, '', '购物', 'bc32c3a89ac80270', 'OUTPUT', NULL, NULL, NULL, 'annod', 1789303251, '', 'Y', 1787150464, '本人');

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

-- 正在导出表  itv_all.billing_category 的数据：~8 rows (大约)
INSERT IGNORE INTO `billing_category` (`id`, `user_id`, `parent_id`, `name`, `path`, `icon`, `sort`, `enabled`, `create_time`, `update_time`) VALUES
	('bc2a0ad6ff433ec7', NULL, NULL, '餐饮', '/bc2a0ad6ff433ec7', NULL, 25, 'Y', 1789814718, 1789818136),
	('bc2fbcd878905dbc', NULL, NULL, '医疗', '/bc2fbcd878905dbc', NULL, 18, 'Y', 1789814718, 1789818136),
	('bc32c3a89ac80270', NULL, NULL, '购物', '/bc32c3a89ac80270', NULL, 24, 'Y', 1789814718, 1789818136),
	('bc8640cb1581c2ae', NULL, NULL, '教育', '/bc8640cb1581c2ae', NULL, 17, 'Y', 1789814718, 1789818136),
	('bce51a450767100c', NULL, NULL, '面包', '/bce51a450767100c', NULL, 27, 'N', 1789814718, 1789906834),
	('bcedb33656f8aaf7', NULL, NULL, '早餐', '/bcedb33656f8aaf7', NULL, 26, 'N', 1789814718, 1789906828),
	('eR-HlZBNn-UymbTV', 'annod', NULL, '水电', '/eR-HlZBNn-UymbTV', NULL, 0, 'Y', 1790601704, 1790601704),
	('uW8vh4pxdxn5gvIp', 'annod', NULL, '房租', '/uW8vh4pxdxn5gvIp', NULL, 0, 'Y', 1790601696, 1790601696);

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

-- 正在导出表  itv_all.blog_article 的数据：~3 rows (大约)
INSERT IGNORE INTO `blog_article` (`id`, `user_id`, `topic_id`, `title`, `summary`, `content`, `cover_file_id`, `cover_url`, `status`, `view_count`, `like_count`, `favorite_count`, `comment_count`, `hot_score`, `publish_time`, `create_time`, `update_time`) VALUES
	('jIITHmFaG1hnZcKU', 'annod', NULL, 'Next.js SSR 实战指南', '服务端渲染提升 SEO 的秘密', '# Next.js SSR\n\nNext.js App Router 默认 **服务端渲染**，利于 SEO。', NULL, NULL, 'deleted', 2, 1, 0, 0, 5, 1787495552, 1787495552, 1787498566),
	('NvoRSsZGt-OSY0Gd', 'annod', 'yTuyeq1I4rp6lDiC', 'Flutter 状态管理入门', '一文搞懂 GetX 状态管理', '# Flutter 状态管理入门\n\n## 为什么需要状态管理\n\nFlutter 应用随着规模增长，**跨组件共享状态** 变得复杂。\n\n```dart\nclass Counter extends GetxController {\n  var count = 0.obs;\n  void increment() => count++;\n}\n```\n\n## GetX 的优势\n\n- 轻量、易用\n- 响应式更新\n- 依赖注入', NULL, NULL, 'published', 31, 1, 0, 2, 44, 1787495552, 1787495552, 1787497645),
	('R_pt5hp3_OPKAVap', 'annod', NULL, 'dsadsad', 'sadsadasd', 'asdasd', NULL, NULL, 'published', 15, 0, 0, 0, 15, 1788451580, 1788451580, 1788451580);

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

-- 正在导出表  itv_all.blog_comment 的数据：~1 rows (大约)
INSERT IGNORE INTO `blog_comment` (`id`, `article_id`, `user_id`, `content`, `like_count`, `status`, `create_time`, `update_time`) VALUES
	('oQnNVt36xgm-Cq3q', 'NvoRSsZGt-OSY0Gd', 'annod', '写得很清晰，收藏了！', 0, 'normal', 1787495552, 1787495552);

-- 导出  表 itv_all.blog_favorite 结构
CREATE TABLE IF NOT EXISTS `blog_favorite` (
  `id` varchar(16) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `article_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fav_user_article` (`user_id`,`article_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 正在导出表  itv_all.blog_favorite 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.blog_like 的数据：~2 rows (大约)
INSERT IGNORE INTO `blog_like` (`id`, `user_id`, `target_type`, `target_id`, `create_time`) VALUES
	('0EKP52eDAp5drfli', 'annod', 'article', 'NvoRSsZGt-OSY0Gd', 1787497645),
	('AKafeQ4XJmQ1wY26', 'annod', 'article', 'jIITHmFaG1hnZcKU', 1787495552);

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

-- 正在导出表  itv_all.blog_topic 的数据：~0 rows (大约)
INSERT IGNORE INTO `blog_topic` (`id`, `user_id`, `name`, `slug`, `description`, `cover_file_id`, `sort`, `status`, `create_time`, `update_time`) VALUES
	('yTuyeq1I4rp6lDiC', 'annod', 'Flutter 实战系列', 'flutter-series', '从零到一：Flutter 应用开发实战', NULL, 0, 'published', 1787495552, 1787495552);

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

-- 正在导出表  itv_all.category 的数据：~8 rows (大约)
INSERT IGNORE INTO `category` (`id`, `pid`, `label`, `value`, `icon`, `desc`, `create_time`, `update_time`, `path`) VALUES
	(1, NULL, '集团', 'company', NULL, NULL, 0, 0, NULL),
	(2, 1, '广东子公司', 'gdcompany', NULL, NULL, 0, 0, NULL),
	(3, 1, '北京子公司', 'bjcompany', NULL, NULL, 0, 0, NULL),
	(4, NULL, '大连集团', 'companydy', NULL, NULL, 0, 0, NULL),
	(5, NULL, '小集团', 'companyxie', NULL, '小集团', 0, 0, 'companyxie'),
	(6, NULL, '宇宙集团', 'companyday', NULL, '宇宙集团', 0, 0, 'companyday'),
	(7, NULL, '星辰未来集团', 'XF-Group', NULL, '宇宙集团', 0, 0, 'XF-Group'),
	(8, NULL, '鸿图伟业集团', 'HW-Group', NULL, '鸿图伟业集团', 1767163658, 1767163658, 'HW-Group');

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

-- 正在导出表  itv_all.chat_group 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_group` (`group_name`, `avatar`, `owner_id`, `announcement`, `create_time`, `update_time`, `id`) VALUES
	('小群', '', 'annod', '', 0, 0, ''),
	('我是一个五人群', '', 'annod', '', 1787150465, 1787150465, 'M_h-3wKYqsYSlMuv');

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

-- 正在导出表  itv_all.chat_group_member 的数据：~9 rows (大约)
INSERT IGNORE INTO `chat_group_member` (`group_id`, `user_id`, `role`, `nickname`, `last_read_time`, `joined_time`, `id`) VALUES
	('M_h-3wKYqsYSlMuv', 'nM4bVvCcXxZzAaSs', 'member', NULL, 0, 1787150465, '0CjbluhJFJlWrj3N'),
	('M_h-3wKYqsYSlMuv', 'oP9iUuYyTtRrEeWw', 'member', NULL, 0, 1787150465, '22QyCNFoXpvZO2sa'),
	('nSgK5B4cg46jtTVD', 'bN2cXmZ7AsDfGhJk', 'member', NULL, 1786719999, 0, 'cgm_00000001'),
	('nSgK5B4cg46jtTVD', '9fFBlumdne3OonzX', 'member', NULL, 1786720004, 0, 'cgm_00000002'),
	('nSgK5B4cg46jtTVD', 'annod', 'owner', NULL, 1787057471, 0, 'cgm_00000003'),
	('M_h-3wKYqsYSlMuv', 'mB5vCcxXzZaAsSdD', 'member', NULL, 0, 1787150465, 'ciKuRzb-SpphVzsf'),
	('M_h-3wKYqsYSlMuv', 'mN7bVcX9ZzAaSsDd', 'member', NULL, 0, 1787150465, 'j_K3Xl7hpi4C0OvR'),
	('M_h-3wKYqsYSlMuv', '69aPXEG5d6IH3_2m', 'member', NULL, 0, 1787150465, 'nOkhPPQDapg9cvaP'),
	('M_h-3wKYqsYSlMuv', 'annod', 'owner', NULL, 1789906805, 1787150465, 'psfu_fiFEla1lXxC');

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

-- 正在导出表  itv_all.chat_messages 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_0 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_1 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_10 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_11 的数据：~2 rows (大约)
INSERT IGNORE INTO `chat_messages_11` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('326a3bf4-1265-483a-b99f-c1ea256e17c6', 'bN2cXmZ7AsDfGhJk', '王浩', '9fFBlumdne3OonzX', '宁大妈', '顶替顶替硒鼓厅需要城村厅需要地硒鼓厅需要地厅需要地硒鼓厅地硒鼓厅城村厅地硒鼓厅需要地厅f', 1, 'text', 1785974774, 1785974774, NULL, NULL, 'SINGLE', NULL),
	('d9b30ec2-1b57-4be5-9583-921efa16d810', 'bN2cXmZ7AsDfGhJk', '王浩', '9fFBlumdne3OonzX', '宁大妈', '大妈你好', 1, 'text', 1785937474, 1785937474, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_12 的数据：~10 rows (大约)
INSERT IGNORE INTO `chat_messages_12` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('2e571ed3-529f-4497-9571-dbbe868c04ae', '9fFBlumdne3OonzX', '宁大妈', 'nSgK5B4cg46jtTVD', '', '你好啊', 0, 'text', 1786719999, 1786719999, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('40c91540-a97b-410f-add0-45feb0587c13', 'bN2cXmZ7AsDfGhJk', '王浩', 'nSgK5B4cg46jtTVD', '', '宁大妈你好啊', 0, 'text', 1786720004, 1786720004, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('50dbb83c-9ac8-4bf7-bdce-ea7482d862fa', '9fFBlumdne3OonzX', '宁大妈', 'nSgK5B4cg46jtTVD', '', '啥', 0, 'text', 1786719851, 1786719851, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('6b7f8026-f5aa-4aa4-bc2e-63153bf85bbd', '9fFBlumdne3OonzX', '宁大妈', 'nSgK5B4cg46jtTVD', '', '我是宁大妈', 0, 'text', 1786719976, 1786719976, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('8fc38313-8525-445c-8522-21948189a272', '9fFBlumdne3OonzX', '宁大妈', 'nSgK5B4cg46jtTVD', '', '嘿', 0, 'text', 1786719821, 1786719821, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('9d8c99b6-4f8e-45a7-b010-761d598b4882', 'bN2cXmZ7AsDfGhJk', '王浩', 'nSgK5B4cg46jtTVD', '', '你们好啊，我是王浩', 0, 'text', 1786719952, 1786719952, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('a21eb614-1fa3-400f-a679-9e2648fcbf76', 'annod', '小哥', 'nSgK5B4cg46jtTVD', '', '啥', 0, 'text', 1786719349, 1786719349, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('a8fa1421-8369-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin3', '铁蛋', '低脂饮食脸色', 0, 'text', 1784462511, 1784462511, NULL, NULL, 'SINGLE', NULL),
	('d48253c9-bace-4e23-9583-a5540e58861c', '9fFBlumdne3OonzX', '宁大妈', 'nSgK5B4cg46jtTVD', '', '你哪位吗', 0, 'text', 1786719478, 1786719478, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD'),
	('d7288ff2-ad8b-47c8-a844-8321d3356345', 'annod', '小哥', 'nSgK5B4cg46jtTVD', '', '你们好', 0, 'text', 1786719254, 1786719254, NULL, NULL, 'GROUP', 'nSgK5B4cg46jtTVD');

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

-- 正在导出表  itv_all.chat_messages_13 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_14 的数据：~3 rows (大约)
INSERT IGNORE INTO `chat_messages_14` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('3420a3e7-6adf-41ff-9521-5946148506a4', 'bN2cXmZ7AsDfGhJk', '王浩', 'annod', '小哥', '什么', 1, 'text', 1786240329, 1786240329, NULL, NULL, 'SINGLE', NULL),
	('80208ffd-0a89-4f3e-8b54-ff397690ec5f', 'annod', '小哥', 'bN2cXmZ7AsDfGhJk', '梁明轩', '？？', 0, 'text', 1787759208, 1787759208, NULL, NULL, 'SINGLE', NULL),
	('d8828281-4e07-461b-9348-aea8886f482b', 'bN2cXmZ7AsDfGhJk', '王浩', 'annod', '小哥', '在可', 1, 'text', 1785937742, 1785937742, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_15 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_16 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_17 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_18 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_19 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_2 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_20 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_21 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_22 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_22` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('3b2a244c-0907-424e-b30f-31be55fd9c50', '9fFBlumdne3OonzX', '宁大妈', 'aS5dFgH8JjKlZxCv', '杨丽', '小可爱', 0, 'text', 1785937686, 1785937686, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_23 的数据：~8 rows (大约)
INSERT IGNORE INTO `chat_messages_23` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('20d0fe45-8255-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '原梓奇葩奇葩', 0, 'text', 1784343743, 1784343743, NULL, NULL, 'SINGLE', NULL),
	('5834c251-8254-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你好', 0, 'text', 1784343407, 1784343407, NULL, NULL, 'SINGLE', NULL),
	('62cfb41e-8255-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '原梓菲棋阿斯顿撒', 0, 'text', 1784343854, 1784343854, NULL, NULL, 'SINGLE', NULL),
	('6fb3f46d-8254-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你好', 0, 'text', 1784343446, 1784343446, NULL, NULL, 'SINGLE', NULL),
	('8e1e55b2-8255-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '枯萎', 0, 'text', 1784343927, 1784343927, NULL, NULL, 'SINGLE', NULL),
	('e0539171-8252-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '原梓菲 ', 0, 'text', 1784342776, 1784342776, NULL, NULL, 'SINGLE', NULL),
	('e65ac3b7-8251-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '？？？', 0, 'text', 1784342357, 1784342357, NULL, NULL, 'SINGLE', NULL),
	('f214b0e5-8252-11f1-953d-2cf05d322bd3', 'admin', '小哥', '9fFBlumdne3OonzX', '宁大妈', '原梓菲sa', 0, 'text', 1784342806, 1784342806, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_24 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_25 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_26 的数据：~10 rows (大约)
INSERT IGNORE INTO `chat_messages_26` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('1e80c6f6-8c71-11f1-92d9-2cf05d322bd3', 'annod', '大哥', 'nxm', '宁大妈', '你有收到没有', 0, 'text', 1785455273, 1785455273, NULL, NULL, 'SINGLE', NULL),
	('2a1b9241-8c71-11f1-92d9-2cf05d322bd3', 'annod', '大哥', 'nxm', '宁大妈', '收到我消息没有', 0, 'text', 1785455293, 1785455293, NULL, NULL, 'SINGLE', NULL),
	('3c1b0567-8c6d-11f1-92d9-2cf05d322bd3', 'nxm', '宁大妈', 'annod', '大哥', '哈', 0, 'text', 1785453605, 1785453605, NULL, NULL, 'SINGLE', NULL),
	('62827513-8253-11f1-953d-2cf05d322bd3', 'nxm', '宁大妈', 'annod', '小哥', '你好', 0, 'text', 1784342994, 1784342994, NULL, NULL, 'SINGLE', NULL),
	('6df14b0c-8c70-11f1-92d9-2cf05d322bd3', 'annod', '大哥', 'nxm', '宁大妈', '我是宁大妈', 0, 'text', 1785454977, 1785454977, NULL, NULL, 'SINGLE', NULL),
	('c41b8a3b-8c70-11f1-92d9-2cf05d322bd3', 'annod', '大哥', 'nxm', '宁大妈', '你能接收到我信息吗', 0, 'text', 1785455122, 1785455122, NULL, NULL, 'SINGLE', NULL),
	('d47925a3-8252-11f1-953d-2cf05d322bd3', 'nxm', '宁大妈', 'annod', '小哥', '好你', 0, 'text', 1784342756, 1784342756, NULL, NULL, 'SINGLE', NULL),
	('db39d61b-8251-11f1-953d-2cf05d322bd3', 'nxm', '宁大妈', 'annod', '小哥', '人', 0, 'text', 1784342338, 1784342338, NULL, NULL, 'SINGLE', NULL),
	('e844031c-8255-11f1-953d-2cf05d322bd3', 'nxm', '宁大妈', 'annod', '小哥', '你好', 0, 'text', 1784344078, 1784344078, NULL, NULL, 'SINGLE', NULL),
	('f81af8c5-8c70-11f1-92d9-2cf05d322bd3', 'annod', '大哥', 'nxm', '宁大妈', '你好', 0, 'text', 1785455209, 1785455209, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_27 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_28 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_29 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_3 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_30 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_30` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('844746b9-2c07-4b9c-9abb-562a44dff023', 'bN2cXmZ7AsDfGhJk', '王浩', 'bV6cCxXzZaAsSdDf', '何静', '小青青', 0, 'text', 1785937830, 1785937830, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_31 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_32 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_33 的数据：~12 rows (大约)
INSERT IGNORE INTO `chat_messages_33` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('4a9e2127-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A1', 0, 'text', 1784354551, 1784354551, NULL, NULL, 'SINGLE', NULL),
	('4b95d85d-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A2', 0, 'text', 1784354552, 1784354552, NULL, NULL, 'SINGLE', NULL),
	('4c9ff807-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A3', 0, 'text', 1784354554, 1784354554, NULL, NULL, 'SINGLE', NULL),
	('4d7559f9-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A4', 0, 'text', 1784354555, 1784354555, NULL, NULL, 'SINGLE', NULL),
	('4e91d39e-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A5', 0, 'text', 1784354557, 1784354557, NULL, NULL, 'SINGLE', NULL),
	('4f5fdefd-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A6', 0, 'text', 1784354559, 1784354559, NULL, NULL, 'SINGLE', NULL),
	('50308a11-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A7', 0, 'text', 1784354560, 1784354560, NULL, NULL, 'SINGLE', NULL),
	('5117422a-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A8', 0, 'text', 1784354562, 1784354562, NULL, NULL, 'SINGLE', NULL),
	('522b3bb7-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A9', 0, 'text', 1784354563, 1784354563, NULL, NULL, 'SINGLE', NULL),
	('576f95ef-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A10', 0, 'text', 1784354572, 1784354572, NULL, NULL, 'SINGLE', NULL),
	('58d3a836-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A11', 0, 'text', 1784354575, 1784354575, NULL, NULL, 'SINGLE', NULL),
	('5a6a039c-826e-11f1-953d-2cf05d322bd3', 'admin', '小哥', 'admin', '小哥', 'A12', 0, 'text', 1784354577, 1784354577, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_34 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_35 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_36 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_37 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_38 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_39 的数据：~9 rows (大约)
INSERT IGNORE INTO `chat_messages_39` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('3daa2888-db4e-4480-a144-c608d155b6e0', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:00', 0, 'call', 1785848944, 1785848944, NULL, NULL, 'SINGLE', NULL),
	('4630b3cb-5aeb-4571-98d7-769c2fec2342', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 01:00', 0, 'call', 1785849714, 1785849714, NULL, NULL, 'SINGLE', NULL),
	('4da9eb4b-9b7c-4c78-bec5-208275227d9b', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:06', 0, 'call', 1785850731, 1785850731, NULL, NULL, 'SINGLE', NULL),
	('60b1a7bb-86f3-4801-b14c-9e6fc796b4b6', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:00', 0, 'call', 1785847989, 1785847989, NULL, NULL, 'SINGLE', NULL),
	('6856229d-9231-401e-aa68-5dac5e327087', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '视频通话 00:00', 0, 'call', 1785850698, 1785850698, NULL, NULL, 'SINGLE', NULL),
	('955f369b-3030-406d-b2fb-8c316c8cd4c9', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:08', 0, 'call', 1785850111, 1785850111, NULL, NULL, 'SINGLE', NULL),
	('a43977eb-259d-4464-80f9-fc9ddf05b331', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:11', 0, 'call', 1785849515, 1785849515, NULL, NULL, 'SINGLE', NULL),
	('da782d51-d0af-43a3-9d43-5890dab5f564', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:00', 0, 'call', 1785850649, 1785850649, NULL, NULL, 'SINGLE', NULL),
	('fafe44cd-f2a6-49fd-ad60-d20289d32c83', 'annod', '小哥', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:00', 0, 'call', 1785848012, 1785848012, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_4 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_40 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_40` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('03e29067-8363-11f1-953d-2cf05d322bd3', 'admin3', '铁蛋', 'nxm', '宁大妈', '你好', 0, 'text', 1784459657, 1784459657, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_41 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_42 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_43 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_44 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_45 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_46 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_47 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_48 的数据：~83 rows (大约)
INSERT IGNORE INTO `chat_messages_48` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('0121d288-5acf-4705-ae48-04c411860953', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '/data/user/0/com.midea.itv/cache/audio_1785848848751.m4a', 1, 'audio', 1785848851, 1785848851, NULL, NULL, 'SINGLE', NULL),
	('01799f01-8cd5-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '为什么不显示呢', 1, 'text', 1785498173, 1785498173, NULL, NULL, 'SINGLE', NULL),
	('046805c0-8cdf-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你是谁啊', 1, 'text', 1785502473, 1785502473, NULL, NULL, 'SINGLE', NULL),
	('05d7e540-0414-43f4-bbaf-a4adfcc7bcea', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '大本营大本营大本营', 1, 'text', 1785513777, 1785513777, NULL, NULL, 'SINGLE', NULL),
	('05ebcf51-5d20-4eb9-87d0-b5904c22a7dd', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785760235, 1785760235, NULL, NULL, 'SINGLE', NULL),
	('097ea1eb-f212-4484-bfb2-0c4024957e71', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785766445, 1785766445, NULL, NULL, 'SINGLE', NULL),
	('0b93c328-8cdf-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '大哥', 1, 'text', 1785502485, 1785502485, NULL, NULL, 'SINGLE', NULL),
	('0decf94e-8cdf-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '小哥', 1, 'text', 1785502489, 1785502489, NULL, NULL, 'SINGLE', NULL),
	('10b416ad-8c71-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '大哥', '怎么不显示啊', 1, 'text', 1785455250, 1785455250, NULL, NULL, 'SINGLE', NULL),
	('15f756f6-8cdf-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '小子', 1, 'text', 1785502502, 1785502502, NULL, NULL, 'SINGLE', NULL),
	('1bfdd7cd-d2e7-42c3-a1f3-6424a6407257', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '/data/user/0/com.midea.itv/cache/audio_1785762367164.m4a', 1, 'audio', 1785762368, 1785762368, NULL, NULL, 'SINGLE', NULL),
	('2a1d0eec-db5e-420e-9208-35776811e7d7', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '语音通话 00:00', 1, 'call', 1785759749, 1785759749, NULL, NULL, 'SINGLE', NULL),
	('2da497a5-402e-4ec1-bacc-caf9fbdfaadc', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785762523, 1785762523, NULL, NULL, 'SINGLE', NULL),
	('2e4a4990-9118-41e8-84d9-f46bd1d4d7cd', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '语音通话 01:01', 1, 'call', 1785762175, 1785762175, NULL, NULL, 'SINGLE', NULL),
	('304f2596-b96d-473d-bdc6-2f61286d6b66', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你在吗', 1, 'text', 1785545612, 1785545612, NULL, NULL, 'SINGLE', NULL),
	('3151a608-0037-4f7c-8112-553dc1151828', 'annod', '小哥', '9fFBlumdne3OonzX', '9fFBlumdne3OonzX', '视频通话 01:09', 1, 'call', 1785762511, 1785762511, NULL, NULL, 'SINGLE', NULL),
	('35c8e3c9-173b-465e-837a-8a7866b01a21', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '？？？', 1, 'text', 1785512457, 1785512457, NULL, NULL, 'SINGLE', NULL),
	('36732d7a-719e-4bb7-adb9-86b91996cfe2', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'sdadsad', 1, 'text', 1785929780, 1785929780, NULL, NULL, 'SINGLE', NULL),
	('3a7e3cc6-b66e-4381-8667-21084962db6b', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你好', 1, 'text', 1785506133, 1785506133, NULL, NULL, 'SINGLE', NULL),
	('47e2e113-6c9d-4d98-ae0d-9ce680e5329f', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '/api/file/perm-stream/JJKVk1Soule5xfvB', 1, 'audio', 1785858141, 1785858141, '/api/file/perm-stream/JJKVk1Soule5xfvB', 7, 'SINGLE', NULL),
	('4dfade8f-8b30-4c0a-8c9e-50e5c1835023', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785760266, 1785760266, NULL, NULL, 'SINGLE', NULL),
	('4e4c8dcb-8fa6-430b-8765-178f57606d95', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '大可', 1, 'text', 1785513463, 1785513463, NULL, NULL, 'SINGLE', NULL),
	('52e185f5-37d3-4d6e-8c65-a482c36fa6df', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785762345, 1785762345, NULL, NULL, 'SINGLE', NULL),
	('57930574-f4ee-4ae1-bb81-3c996120659e', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '原梓菲sa', 1, 'text', 1785512472, 1785512472, NULL, NULL, 'SINGLE', NULL),
	('58d423bc-8cd5-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '我是谢芊芊', 1, 'text', 1785498320, 1785498320, NULL, NULL, 'SINGLE', NULL),
	('5a4674af-8c71-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '大哥', '这是从pc发送过去的', 1, 'text', 1785455373, 1785455373, NULL, NULL, 'SINGLE', NULL),
	('5b612bb4-b60b-4366-9f67-80a22a17578b', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你需要城要需要需要地克格勃克格勃厅地克格勃厅地克格勃厅地克格勃厅地克格勃厅地克格勃厅地克格勃厅地克格勃厅地克格勃厅需要地李厚霖fdsfdsfdsfdsfdsfdsfds 大规模需要需要需要地厅', 1, 'text', 1785513549, 1785513549, NULL, NULL, 'SINGLE', NULL),
	('608a1f4f-8cd5-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'asdsa', 1, 'text', 1785498333, 1785498333, NULL, NULL, 'SINGLE', NULL),
	('6364043d-8cd5-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'dsadsa', 1, 'text', 1785498337, 1785498337, NULL, NULL, 'SINGLE', NULL),
	('66e0c2de-3f0a-4b45-afd6-7277bf19a5f4', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785844179, 1785844179, NULL, NULL, 'SINGLE', NULL),
	('73a4ee85-3511-427c-a99a-a09ec3602267', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你厅', 1, 'text', 1785936079, 1785936079, NULL, NULL, 'SINGLE', NULL),
	('74c98add-0e33-4878-8904-9f63630bebca', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '/api/file/perm-stream/ScP6Ng1II7shWUSY', 1, 'audio', 1785856992, 1785856992, '/api/file/perm-stream/ScP6Ng1II7shWUSY', 4, 'SINGLE', NULL),
	('758512d7-8c70-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '大哥', '接收不了', 1, 'text', 1785454990, 1785454990, NULL, NULL, 'SINGLE', NULL),
	('7f626e1e-a98c-4178-9830-989b48746ee8', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '大本营大本营基本', 1, 'text', 1785513789, 1785513789, NULL, NULL, 'SINGLE', NULL),
	('82a65de7-713d-4ea0-a449-a8a19e9cb763', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785762259, 1785762259, NULL, NULL, 'SINGLE', NULL),
	('83fe1477-1045-4ef8-9efb-2b3c685130cc', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785762076, 1785762076, NULL, NULL, 'SINGLE', NULL),
	('8d282380-9348-4703-b409-5bed0b382533', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你想做咩', 1, 'text', 1785506144, 1785506144, NULL, NULL, 'SINGLE', NULL),
	('91751db2-90d8-4b10-a4a0-c40fea10972f', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '/data/user/0/com.midea.itv/cache/audio_1785762369657.m4a', 1, 'audio', 1785762372, 1785762372, NULL, NULL, 'SINGLE', NULL),
	('92b2032b-bfc4-4500-b319-c5883a26b368', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '可以做咩啊', 1, 'text', 1785506182, 1785506182, NULL, NULL, 'SINGLE', NULL),
	('93490e1c-e93f-4b19-b109-bc058aacf314', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你好', 1, 'text', 1785506123, 1785506123, NULL, NULL, 'SINGLE', NULL),
	('95f14549-708a-4d64-83da-26af30aa8dea', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785846884, 1785846884, NULL, NULL, 'SINGLE', NULL),
	('99cb2e2d-28a0-4c7e-ad61-177fea0012e6', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '啥鸡不鸡的', 1, 'text', 1785513529, 1785513529, NULL, NULL, 'SINGLE', NULL),
	('9ada2d97-1674-4509-af6c-90e81a9ce8e1', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785760602, 1785760602, NULL, NULL, 'SINGLE', NULL),
	('9c50b67c-fb34-4386-a977-ce8cb0164d14', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '语音通话 00:00', 1, 'call', 1785759677, 1785759677, NULL, NULL, 'SINGLE', NULL),
	('9d6b1970-5646-4a38-b45a-b185e8a0cacd', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785762103, 1785762103, NULL, NULL, 'SINGLE', NULL),
	('9dd110f0-8cd5-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你好', 1, 'text', 1785498435, 1785498435, NULL, NULL, 'SINGLE', NULL),
	('a19e7125-82bd-4d47-bb1d-00b8a5655399', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'sdads', 1, 'text', 1785511358, 1785511358, NULL, NULL, 'SINGLE', NULL),
	('a1da1f31-a923-4777-bd0b-4dfc97d033f7', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785762276, 1785762276, NULL, NULL, 'SINGLE', NULL),
	('a1f9f99c-8cd5-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你', 1, 'text', 1785498442, 1785498442, NULL, NULL, 'SINGLE', NULL),
	('a4fae52d-8cd5-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你好', 1, 'text', 1785498447, 1785498447, NULL, NULL, 'SINGLE', NULL),
	('a5b7f375-6b38-4d52-a050-c10cbab446c5', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '/data/user/0/com.midea.itv/cache/audio_1785759835143.m4a', 1, 'audio', 1785759837, 1785759837, NULL, NULL, 'SINGLE', NULL),
	('a7c4314a-8cd5-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '克格勃厅暮云春树', 1, 'text', 1785498452, 1785498452, NULL, NULL, 'SINGLE', NULL),
	('a9662cf6-8cd5-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '范德萨发达苛', 1, 'text', 1785498455, 1785498455, NULL, NULL, 'SINGLE', NULL),
	('ab2f8eba-a30c-489d-ad09-4a501de6f0b3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你吖才做鸡', 1, 'text', 1785513511, 1785513511, NULL, NULL, 'SINGLE', NULL),
	('aedf2f44-7839-4150-b704-49b5d1bf5bac', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你想做鸡不', 1, 'text', 1785513497, 1785513497, NULL, NULL, 'SINGLE', NULL),
	('b4388dd2-5c58-42d5-854b-4ff625994db3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '??', 1, 'text', 1785512493, 1785512493, NULL, NULL, 'SINGLE', NULL),
	('b828c465-a3f1-42ee-9ff4-3e83f948c916', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '/api/file/perm-stream/pE7sLGLwbA8FzTaS', 1, 'audio', 1785858119, 1785858119, '/api/file/perm-stream/pE7sLGLwbA8FzTaS', 4, 'SINGLE', NULL),
	('b8853157-fbc9-4e55-8b04-36a7aeef9e43', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785762880, 1785762880, NULL, NULL, 'SINGLE', NULL),
	('ba558133-8cd5-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '432432', 1, 'text', 1785498483, 1785498483, NULL, NULL, 'SINGLE', NULL),
	('bc05b48e-66f7-4e81-b9f6-5b51cb966a31', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '12321', 1, 'text', 1786719123, 1786719123, NULL, NULL, 'SINGLE', NULL),
	('c2b0499b-eecc-4024-8f00-2c54147e81a2', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785846965, 1785846965, NULL, NULL, 'SINGLE', NULL),
	('ca344234-29b7-4083-9309-3542acd51a9d', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '语音通话 00:00', 1, 'call', 1785845751, 1785845751, NULL, NULL, 'SINGLE', NULL),
	('d01370cc-ad82-4445-9c72-3e0f17b86f44', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '32132', 1, 'text', 1785929749, 1785929749, NULL, NULL, 'SINGLE', NULL),
	('d106db0a-8cd4-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '你好', 1, 'text', 1785498092, 1785498092, NULL, NULL, 'SINGLE', NULL),
	('d6bf3b2a-a88c-4ff3-8bb7-d8cd44e40f9f', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785845647, 1785845647, NULL, NULL, 'SINGLE', NULL),
	('d7952b8a-9d59-42c4-b673-31aa8a43b1d9', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785844171, 1785844171, NULL, NULL, 'SINGLE', NULL),
	('d8d770f9-41f2-4f34-9c01-0c71c544ca2e', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 01:43', 1, 'call', 1785848693, 1785848693, NULL, NULL, 'SINGLE', NULL),
	('d931a2b1-8cd4-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你想干嘛', 1, 'text', 1785498106, 1785498106, NULL, NULL, 'SINGLE', NULL),
	('db9d0c69-d324-416e-bd2e-b8a69387faa0', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785759615, 1785759615, NULL, NULL, 'SINGLE', NULL),
	('de2c5770-5221-4ad0-b419-46a4c57b56e7', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785799433, 1785799433, NULL, NULL, 'SINGLE', NULL),
	('e52b09eb-cfae-44a2-b785-dbdca12e0714', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '/api/file/perm-stream/jpwQKjACaQyTVqEV', 1, 'audio', 1785857135, 1785857135, '/api/file/perm-stream/jpwQKjACaQyTVqEV', 3, 'SINGLE', NULL),
	('e74699fb-8cd4-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '我想干死你', 1, 'text', 1785498129, 1785498129, NULL, NULL, 'SINGLE', NULL),
	('e7a686c7-c2ea-44d6-955e-529f847d5d0b', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '/data/user/0/com.midea.itv/cache/audio_1785759823563.m4a', 1, 'audio', 1785759823, 1785759823, NULL, NULL, 'SINGLE', NULL),
	('e8ea3958-2b22-46ae-abfe-e314a4dfa3eb', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '视频通话 00:00', 1, 'call', 1785762048, 1785762048, NULL, NULL, 'SINGLE', NULL),
	('ec0f91bd-800e-4b30-b3c9-a61f482e8dc3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785759632, 1785759632, NULL, NULL, 'SINGLE', NULL),
	('edd21e02-4b60-4518-948a-195e2e45cc98', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '语音通话 00:39', 1, 'call', 1785848747, 1785848747, NULL, NULL, 'SINGLE', NULL),
	('f2bfd9da-b972-40d4-9a9b-78b0fb2fb692', 'annod', '小哥', '9fFBlumdne3OonzX', '9fFBlumdne3OonzX', '视频通话 00:56', 1, 'call', 1785848825, 1785848825, NULL, NULL, 'SINGLE', NULL),
	('f3e43b7f-8cde-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你好', 1, 'text', 1785502445, 1785502445, NULL, NULL, 'SINGLE', NULL),
	('f4e837b4-8cd4-11f1-92d9-2cf05d322bd3', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '我要干死你', 1, 'text', 1785498152, 1785498152, NULL, NULL, 'SINGLE', NULL),
	('f8a2e2f4-576c-45c8-ac6f-b9482fc97d9f', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '小哥', 1, 'text', 1785513471, 1785513471, NULL, NULL, 'SINGLE', NULL),
	('fb1ae709-c855-4c71-ac34-de0ec8082243', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '视频通话 00:00', 1, 'call', 1785760049, 1785760049, NULL, NULL, 'SINGLE', NULL),
	('fceea71c-8c70-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '大哥', '324123', 1, 'text', 1785455217, 1785455217, NULL, NULL, 'SINGLE', NULL),
	('ffc708ae-8cde-11f1-92d9-2cf05d322bd3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '你好', 1, 'text', 1785502465, 1785502465, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_49 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_5 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_50 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_51 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_52 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_53 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_54 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_55 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_56 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_57 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_57` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('4d5dff11-f84b-43ec-8a41-23f61129f0ca', 'annod', '邓丹丹', 'M_h-3wKYqsYSlMuv', '', '你好', 0, 'text', 1787319380, 1787319380, NULL, NULL, 'GROUP', 'M_h-3wKYqsYSlMuv');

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

-- 正在导出表  itv_all.chat_messages_58 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_59 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_6 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_60 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_60` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('c32407eb-b3d9-4d20-beff-dde11c28a305', 'annod', '小哥', '69aPXEG5d6IH3_2m', '张伟 ', '大伟哥', 0, 'text', 1785937004, 1785937004, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_61 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_62 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_63 的数据：~3 rows (大约)
INSERT IGNORE INTO `chat_messages_63` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('069138aa-8623-4e24-83af-8def7dc739dd', '9fFBlumdne3OonzX', '宁大妈', '9fFBlumdne3OonzX', '宁大妈', '你好', 0, 'text', 1785935327, 1785935327, NULL, NULL, 'SINGLE', NULL),
	('ac9d0aac-d029-4eff-8e6f-950f4166b5ba', '9fFBlumdne3OonzX', '宁大妈', '9fFBlumdne3OonzX', '宁大妈', '你好', 0, 'text', 1785935073, 1785935073, NULL, NULL, 'SINGLE', NULL),
	('cff92ba2-fc99-4b58-889a-33d237b051d0', '9fFBlumdne3OonzX', '宁大妈', '9fFBlumdne3OonzX', '宁大妈', '/api/file/perm-stream/I2Mhto_pb6F_Vvl7', 0, 'audio', 1785856949, 1785856949, '/api/file/perm-stream/I2Mhto_pb6F_Vvl7', 4, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_7 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.chat_messages_8 的数据：~1 rows (大约)
INSERT IGNORE INTO `chat_messages_8` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`, `audio_url`, `duration`, `chat_type`, `group_id`) VALUES
	('1ea30cc3-15bb-4762-831b-8c6df3bb652d', '9fFBlumdne3OonzX', '宁大妈', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', '铁蛋', '视频通话 00:53', 0, 'call', 1785850231, 1785850231, NULL, NULL, 'SINGLE', NULL);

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

-- 正在导出表  itv_all.chat_messages_9 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.employee 的数据：~1 rows (大约)
INSERT IGNORE INTO `employee` (`user_id`, `employee_no`, `entry_date`, `resign_date`, `position_code`, `position_level_code`, `status`, `architecture_id`, `supervisor_id`, `work_phone`, `work_email`, `bank_card_no`, `bank_name`, `bank_branch`, `bank_account_name`, `bank_province`, `bank_city`, `bank_swift_code`, `emergency_contact`, `emergency_phone`, `emergency_relation`, `gmt_create`, `gmt_modified`, `creator`, `modifier`, `is_deleted`, `version`, `ext`) VALUES
	('69aPXEG5d6IH3_2m', 'EMP26000001', '2026-08-19', NULL, 'FRONTEND', 'P1', 'probation', 'PndM-RKv8H2sQwmv', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-08-29 16:37:27.784', '2026-08-29 16:41:41.000', 'annod', 'annod', 0, 2, NULL);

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

-- 正在导出表  itv_all.employee_attachment 的数据：~2 rows (大约)
INSERT IGNORE INTO `employee_attachment` (`id`, `user_id`, `category`, `category_label`, `file_id`, `file_name`, `file_size`, `mime_type`, `description`, `is_required`, `sort_order`, `gmt_create`, `gmt_modified`, `creator`, `modifier`, `is_deleted`) VALUES
	('nqoFqSDZy6hSc60l', '69aPXEG5d6IH3_2m', 'contract', '劳动合同', 'aiXKVkcTFf_0xSDM', '新建文本文档.txt', 0, 'text/plain', NULL, 0, 0, '2026-08-29 16:43:40.851', '2026-08-29 16:43:56.000', 'annod', 'annod', 1),
	('RRqHzh4UMw0UqC2C', '69aPXEG5d6IH3_2m', 'id_card', '身份证', 'F4FQLCdk6iUuIJyM', 'jimeng-2026-03-21-6591-生成一个古代女性，20岁， 1.7米 gc动画3d风格.png', 3227103, 'image/png', NULL, 0, 0, '2026-08-29 16:43:17.824', '2026-08-29 16:43:17.824', 'annod', NULL, 0);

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

-- 正在导出表  itv_all.employee_log 的数据：~6 rows (大约)
INSERT IGNORE INTO `employee_log` (`id`, `user_id`, `operator_id`, `action`, `action_label`, `before_data`, `after_data`, `remark`, `ip_address`, `user_agent`, `gmt_create`, `is_deleted`) VALUES
	('BaU8TM5maZ340_3F', '69aPXEG5d6IH3_2m', 'annod', 'attachment_delete', '删除附件', '{"attachmentId":"nqoFqSDZy6hSc60l","category":"contract","fileId":"aiXKVkcTFf_0xSDM"}', NULL, NULL, NULL, NULL, '2026-08-29 16:43:56.444', 0),
	('II5W40d5RF7o4Iek', '69aPXEG5d6IH3_2m', 'annod', 'update', '更新员工', '{"employeeNo":"EMP26000001","status":"probation","architectureId":"PndM-RKv8H2sQwmv","supervisorId":null}', '{"employeeNo":"EMP26000001","status":"probation","architectureId":"PndM-RKv8H2sQwmv","supervisorId":null}', NULL, NULL, NULL, '2026-08-29 16:41:41.804', 0),
	('IPTSoi-RYUAXUkLg', '69aPXEG5d6IH3_2m', 'annod', 'attachment_upload', '上传附件', NULL, '{"attachmentId":"RRqHzh4UMw0UqC2C","category":"id_card","fileId":"F4FQLCdk6iUuIJyM"}', NULL, NULL, NULL, '2026-08-29 16:43:17.832', 0),
	('NkNsqXClHdLMgcmw', '69aPXEG5d6IH3_2m', 'annod', 'update', '更新员工', '{"employeeNo":"EMP26000001","status":"probation","architectureId":null,"supervisorId":null}', '{"employeeNo":"EMP26000001","status":"probation","architectureId":"PndM-RKv8H2sQwmv","supervisorId":null}', NULL, NULL, NULL, '2026-08-29 16:41:28.839', 0),
	('UU3a62AFbmj86XId', '69aPXEG5d6IH3_2m', 'annod', 'attachment_upload', '上传附件', NULL, '{"attachmentId":"nqoFqSDZy6hSc60l","category":"contract","fileId":"aiXKVkcTFf_0xSDM"}', NULL, NULL, NULL, '2026-08-29 16:43:40.856', 0),
	('vXnJtgJ4p0UKJkoU', '69aPXEG5d6IH3_2m', 'annod', 'create', '创建员工', NULL, '{"employeeNo":"EMP26000001","entryDate":"2026-08-19"}', NULL, NULL, NULL, '2026-08-29 16:37:27.790', 0);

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

-- 正在导出表  itv_all.family 的数据：~1 rows (大约)
INSERT IGNORE INTO `family` (`id`, `family_name`, `ownerId`, `avatar`, `desc`, `create_time`, `update_time`) VALUES
	('TdHsLjZ5Jp9nEqWn', '大象之家', 'annod', '', '大象的老家', 1770826334, 1770826334);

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

-- 正在导出表  itv_all.family_member 的数据：~25 rows (大约)
INSERT IGNORE INTO `family_member` (`id`, `familyId`, `userId`, `status`, `role`, `enabled`, `desc`, `applied_time`, `approved_time`, `rejected_time`) VALUES
	('_Qv8JszKh_yk29z5', 'TdHsLjZ5Jp9nEqWn', 'vC7xXzZaAsSdDfFg', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('13sowhBHEAwGUJzD', 'TdHsLjZ5Jp9nEqWn', 'lK8jHhGgFfDdSsAa', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('2uvg_A9-iY_k_ss9', 'TdHsLjZ5Jp9nEqWn', 'zA0sSdDfFgGhHjJk', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('47OY6AYXRRs_-N2T', 'TdHsLjZ5Jp9nEqWn', 'fM0aKpL9QwErTyUi', 1, 'member', 'Y', '审核通过', 1770826334, 1770827467, NULL),
	('7RstzvGo3A4mGcVO', 'TdHsLjZ5Jp9nEqWn', 'cX8zZaAsSdDfFgGh', 4, 'member', 'Y', NULL, 1770826334, NULL, NULL),
	('7Wx-qHx2woykgsv4', 'TdHsLjZ5Jp9nEqWn', 'bN2cXmZ7AsDfGhJk', 4, 'member', 'Y', NULL, 1770826334, NULL, NULL),
	('8Bi9ZHkbkdhQpQ6e', 'TdHsLjZ5Jp9nEqWn', 'bV6cCxXzZaAsSdDf', 4, 'member', 'Y', NULL, 1770826334, NULL, NULL),
	('8J5lWipq-0aP32H9', 'TdHsLjZ5Jp9nEqWn', 'xQ1wEeRrTtYyUuIi', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('AHauQ17FdZtxnvMQ', 'TdHsLjZ5Jp9nEqWn', 'nM4bVvCcXxZzAaSs', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('CcWVebxBPZJl27S9', 'TdHsLjZ5Jp9nEqWn', 'xZ9aAsSdDfFgGhHj', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('ceGsGkNMbFyZsQ3U', 'TdHsLjZ5Jp9nEqWn', 'annod', 1, 'owner', 'Y', NULL, 1770826334, NULL, NULL),
	('dBlsJfeiLYWHp_nC', 'TdHsLjZ5Jp9nEqWn', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('dMecMt4I3tyK5L9q', 'TdHsLjZ5Jp9nEqWn', 'zX4cVbN6MmLkJhGf', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('gDy2BvTRqk8UNPP1', 'TdHsLjZ5Jp9nEqWn', 'qW3eRtY5UuIoPaSd', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('gpxaN-CurtXriKEk', 'TdHsLjZ5Jp9nEqWn', 'ab254513-d6cb-4613-bcee-bc79ef016b6a', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('IslUphFnsHaTHzzt', 'TdHsLjZ5Jp9nEqWn', 'mB5vCcxXzZaAsSdD', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('l4M0e9KD9uETQ2d5', 'TdHsLjZ5Jp9nEqWn', 'mN7bVcX9ZzAaSsDd', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('LkLi2DyVbzfh_6cx', 'TdHsLjZ5Jp9nEqWn', 'oP9iUuYyTtRrEeWw', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('LLDTvsz7iro9-0iW', 'TdHsLjZ5Jp9nEqWn', 'pO6iUyT4RrEeWwQq', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('N65vAg_UR1uJPwiy', 'TdHsLjZ5Jp9nEqWn', 'cV2bNnMmLlKkJjHh', 0, 'member', 'Y', '被管理员移除', 1770826334, NULL, NULL),
	('NeFqs5oyVyeV-bXg', 'TdHsLjZ5Jp9nEqWn', 'be3327c7-fc6d-4d15-b988-8d81bda5f2ec', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('sfNqUQNBYeCSgmvF', 'TdHsLjZ5Jp9nEqWn', 'aS5dFgH8JjKlZxCv', 0, 'member', 'Y', '被管理员移除', 1770826334, NULL, NULL),
	('tqER9AqipaPKSybc', 'TdHsLjZ5Jp9nEqWn', 'vB3nMmLlKkJjHhGg', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('xmG47px3ZpI1t_gl', 'TdHsLjZ5Jp9nEqWn', '9fFBlumdne3OonzX', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL),
	('YtfRDiGSBVGYuTf7', 'TdHsLjZ5Jp9nEqWn', '69aPXEG5d6IH3_2m', 4, 'member', 'Y', NULL, 1770827291, NULL, NULL);

-- 导出  表 itv_all.file_access_token 结构
CREATE TABLE IF NOT EXISTS `file_access_token` (
  `id` varchar(255) NOT NULL,
  `file_id` varchar(16) NOT NULL,
  `type` char(12) DEFAULT NULL COMMENT '地址类型: perm-anon/perm-auth/temp-auth/temp-anon; NULL=旧2h临时地址',
  `expire_at` int(10) unsigned NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1786054604,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.file_access_token 的数据：~9 rows (大约)
INSERT IGNORE INTO `file_access_token` (`id`, `file_id`, `type`, `expire_at`, `create_time`) VALUES
	('-c4tgpkWCm7upjWN', '2fHSAWVNYdt1HeeJ', 'perm-anon', 0, 1787835094),
	('7d_9Fc-Kit4-BNko', '2fHSAWVNYdt1HeeJ', 'perm-auth', 0, 1787834617),
	('d4aTo0EAIZ7txssz', '2fHSAWVNYdt1HeeJ', 'perm-anon', 0, 1787834605),
	('DXmNNpQQOqF8WNWg', '-US8z4Rm4deY-cR2', 'perm-anon', 0, 1787836877),
	('dyrMaD8Oxtjm3p3E', '4FNo44dwIjlKkt9V', 'perm-anon', 0, 1787836712),
	('i7KNQHli2CBjs633', 'pE7sLGLwbA8FzTaS', 'perm-anon', 0, 1787992095),
	('LaKPu4T0YZzC34rg', '2fHSAWVNYdt1HeeJ', 'perm-anon', 0, 1787834592),
	('Ljca9lIDS6fZ0JhT', 'NYYoU7BZP1c6bVSH', 'perm-anon', 0, 1787837046),
	('MsaFKzAAeAFXIw85', '9CcEfM9xwRj87Cid', 'perm-anon', 0, 1787836690);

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

-- 正在导出表  itv_all.file_record 的数据：~13 rows (大约)
INSERT IGNORE INTO `file_record` (`id`, `original_name`, `storage_name`, `storage_path`, `mime_type`, `size`, `access_count`, `create_time`, `update_time`) VALUES
	('-US8z4Rm4deY-cR2', 'jimeng-2026-03-21-6591-生成一个古代女性，20岁， 1.7米 gc动画3d风格.jpg', 'OMTSsFkvyEVJpo3o.jpg', 'permanent/20260827/OMTSsFkvyEVJpo3o.jpg', 'image/jpeg', 100564, 1, 1787836877, 1787836877),
	('2fHSAWVNYdt1HeeJ', 'microbial-cell-culture.jpg', 'vjEQ-JMPwSpQu6Qi.jpg', 'permanent/20260827/vjEQ-JMPwSpQu6Qi.jpg', 'image/jpeg', 45172, 9, 1787831058, 1787835098),
	('4FNo44dwIjlKkt9V', 'jimeng-2026-03-21-7383-生成一个古代男性，20岁， 1.8米  gc动画3d风格.jpg', 'dWMwYGLT86HtBShv.jpg', 'permanent/20260827/dWMwYGLT86HtBShv.jpg', 'image/jpeg', 55932, 1, 1787836712, 1787836712),
	('9CcEfM9xwRj87Cid', '9386a544-8bb4-4058-a9e6-a189361115d6.jpg', '2Y7MC3YWHxuI5ajT.jpg', 'permanent/20260827/2Y7MC3YWHxuI5ajT.jpg', 'image/jpeg', 168003, 1, 1787836690, 1787836690),
	('F4FQLCdk6iUuIJyM', 'jimeng-2026-03-21-6591-生成一个古代女性，20岁， 1.7米 gc动画3d风格.png', 'oToMWnwevz6v6RSb.png', 'permanent/20260829/oToMWnwevz6v6RSb.png', 'image/png', 3227103, 2, 1787992997, 1787993004),
	('FB1CCqElxvXRLAnV', 'avatar_1789050004897.jpg', '48kA3i2EhcCeaMbu.jpg', 'permanent/20260910/48kA3i2EhcCeaMbu.jpg', 'image/jpeg', 19154, 53, 1789050004, 1794830867),
	('JJKVk1Soule5xfvB', 'voice.webm', 'VGfpJuU8lx8ndV_K.webm', 'permanent/20260804/VGfpJuU8lx8ndV_K.webm', 'audio/webm', 7207, 1, 1785858141, 1786202559),
	('NYYoU7BZP1c6bVSH', 'jimeng-2026-03-21-7383-生成一个古代男性，20岁， 1.8米  gc动画3d风格.jpg', 'PjmYel7JoslUWbxS.jpg', 'permanent/20260827/PjmYel7JoslUWbxS.jpg', 'image/jpeg', 55932, 1, 1787837046, 1787837046),
	('pE7sLGLwbA8FzTaS', 'voice_1785858118838.m4a', 'frcZOo1ex5RNaDJi.m4a', 'permanent/20260804/frcZOo1ex5RNaDJi.m4a', 'audio/mp4', 78279, 2, 1785858118, 1787992099),
	('U4d31MvModOZ90VW', 'microbial-cell-culture.jpg', 'LW5n7beAndK4PJGd.jpg', 'permanent/20260831/LW5n7beAndK4PJGd.jpg', 'image/jpeg', 45172, 6, 1788187584, 1794837807),
	('UbSmnh-BgeCdTi-9', 'billing_20260831215600.zip', 'vsxTbB181oHRInQQ.zip', 'permanent/20260831/vsxTbB181oHRInQQ.zip', 'application/x-zip-compressed', 82487, 2, 1788187258, 1788187604),
	('VUsaP1SRMlof7Hzp', 'microbial-cell-culture.jpg', 'RsnriBs2eRsNDwFm.jpg', 'permanent/20260831/RsnriBs2eRsNDwFm.jpg', 'image/jpeg', 45172, 143, 1788185005, 1788186493);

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

-- 正在导出表  itv_all.file_temp 的数据：~0 rows (大约)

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

-- 正在导出表  itv_all.quick_code 的数据：~47 rows (大约)
INSERT IGNORE INTO `quick_code` (`id`, `pid`, `label`, `value`, `path`, `icon`, `desc`, `create_time`, `update_time`, `group_code`) VALUES
	(13, NULL, '京东', 'jd', 'jd', NULL, NULL, 1770908924, 1770908924, 'platform'),
	(14, NULL, '淘宝', 'taobao', 'taobao', NULL, NULL, 1770908939, 1770908939, 'platform'),
	(15, NULL, '阿里巴巴', '1688', '1688', NULL, NULL, 1770908959, 1770908959, 'platform'),
	(16, NULL, '抖音', 'titok', 'titok', NULL, NULL, 1770908981, 1770908981, 'platform'),
	(17, NULL, '教育', 'LEARN', 'LEARN', NULL, NULL, 1770909120, 1770909120, 'BILLING_TYPE'),
	(18, NULL, '医疗', 'DOCTOR', 'DOCTOR', NULL, NULL, 1770909208, 1770909208, 'BILLING_TYPE'),
	(19, NULL, '收入', 'INPUT', 'INPUT', NULL, NULL, 1770909351, 1770909351, 'INPUT_OUTPUT'),
	(20, NULL, '支出', 'OUTPUT', 'OUTPUT', NULL, NULL, 1770909374, 1770909374, 'INPUT_OUTPUT'),
	(21, NULL, 'APP', 'app', '/app', NULL, '原生App', 1785596213, 1785596213, 'APP_TYPE'),
	(22, NULL, 'H5', 'h5', '/h5', NULL, 'H5应用', 1785596213, 1785596213, 'APP_TYPE'),
	(23, NULL, '小程序', 'mini_program', '/mini_program', NULL, '小程序', 1785596213, 1785596213, 'APP_TYPE'),
	(24, NULL, '购物', '购物', '购物', NULL, NULL, 1786103952, 1786103952, 'BILLING_TYPE'),
	(25, NULL, '餐饮', '餐饮', '餐饮', NULL, NULL, 1786103976, 1786103976, 'BILLING_TYPE'),
	(26, 25, '早餐', '早餐', '餐饮/早餐', NULL, NULL, 1786202867, 1786202867, 'BILLING_TYPE'),
	(27, 26, '面包', '面包', '餐饮/早餐/面包', NULL, NULL, 1786202983, 1786202983, 'BILLING_TYPE'),
	(28, NULL, '前端开发', 'FRONTEND', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(29, NULL, '后端开发', 'BACKEND', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(30, NULL, '产品经理', 'PM', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(31, NULL, 'UI设计', 'UI', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(32, NULL, '测试工程师', 'QA', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(33, NULL, '运维工程师', 'OPS', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(34, NULL, '项目经理', 'PJM', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(35, NULL, '人力资源', 'HR', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(36, NULL, '财务', 'FINANCE', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION'),
	(37, NULL, 'P1', 'P1', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(38, NULL, 'P2', 'P2', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(39, NULL, 'P3', 'P3', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(40, NULL, 'P4', 'P4', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(41, NULL, 'P5', 'P5', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(42, NULL, 'P6', 'P6', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(43, NULL, 'P7', 'P7', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(44, NULL, 'P8', 'P8', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(45, NULL, 'P9', 'P9', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(46, NULL, 'P10', 'P10', NULL, NULL, NULL, 1787990726, 1787990726, 'POSITION_LEVEL'),
	(47, NULL, '试用期', 'probation', NULL, NULL, NULL, 1787990726, 1787990726, 'EMPLOYEE_STATUS'),
	(48, NULL, '在职', 'active', NULL, NULL, NULL, 1787990726, 1787990726, 'EMPLOYEE_STATUS'),
	(49, NULL, '离职', 'resigned', NULL, NULL, NULL, 1787990726, 1787990726, 'EMPLOYEE_STATUS'),
	(50, NULL, '身份证', 'id_card', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(51, NULL, '学历证书', 'education', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(52, NULL, '劳动合同', 'contract', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(53, NULL, '证件照', 'photo', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(54, NULL, '简历', 'resume', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(55, NULL, '社保卡', 'social_security', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(56, NULL, '银行卡', 'bank_card', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(57, NULL, '体检报告', 'health_report', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(58, NULL, '录用通知书', 'offer', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY'),
	(59, NULL, '其他', 'others', NULL, NULL, NULL, 1787990726, 1787990726, 'ATTACHMENT_CATEGORY');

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

-- 正在导出表  itv_all.quick_code_group 的数据：~4 rows (大约)
INSERT IGNORE INTO `quick_code_group` (`id`, `group_label`, `group_value`, `icon`, `desc`, `create_time`, `update_time`) VALUES
	(5, '帐单分类', 'BILLING_TYPE', NULL, NULL, 1767608018, 1770909086),
	(8, '平台', 'PLATFORM', NULL, NULL, 1770908907, 1770909039),
	(9, '收入支出', 'INPUT_OUTPUT', NULL, NULL, 1770909334, 1770909334),
	(10, '应用类型', 'APP_TYPE', NULL, '应用类型：app/h5/小程序', 1785596213, 1785596213);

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

-- 正在导出表  itv_all.resource 的数据：~59 rows (大约)
INSERT IGNORE INTO `resource` (`id`, `pid`, `resource_name`, `resource_code`, `resource_path`, `type`, `resource_type`, `system`, `icon`, `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`) VALUES
	('19qnI_V3I09Q6dvI', 'HjqelqKioCBB8LMp', '帐单', NULL, '/billing', 'PAGE', 'PC', 'system', NULL, 1770907986, 1, NULL, NULL, NULL, 'Y', NULL),
	('4bR0TaI7MX9mGkm3', 'Hm9uvjSnAwsJCp4y', '菜单管理', NULL, '/menu', 'PAGE', 'PC', 'system', '', 1770438117, 1, NULL, NULL, NULL, 'Y', NULL),
	('79SbT6KED4clQrRQ', 'wvvniubmxiWKrW8K', '工厂', NULL, '/3d/factory', 'PAGE', 'PC', 'system', NULL, 1781356371, 1, NULL, NULL, NULL, 'Y', NULL),
	('8ki4qB_qoVdFT2n6', '4bR0TaI7MX9mGkm3', '编辑', 'menu:btn:edit', NULL, 'ELEMENT', 'PC', 'system', NULL, 1770438117, 2, NULL, NULL, NULL, 'Y', NULL),
	('8zHAXgGXMSCpcpXj', NULL, '应用', NULL, NULL, 'MENU', 'PC', 'MOBILE', NULL, 1786054604, 1, NULL, NULL, NULL, 'Y', NULL),
	('9C1vsoMOsMy9EtsY', 'Hm9uvjSnAwsJCp4y', '用户管理', NULL, '/auth/user', 'PAGE', 'PC', 'system', NULL, 1770955648, 5, NULL, NULL, NULL, 'Y', NULL),
	('9IX2UlfziWvzV4Ey', 'Hm9uvjSnAwsJCp4y', '应该模块管理', NULL, '/resource-module', 'PAGE', 'PC', 'system', NULL, 1786054604, 10, NULL, NULL, NULL, 'Y', NULL),
	('appMgmtMenu0801', 'Hm9uvjSnAwsJCp4y', '应用管理', 'app:manage', '/app', 'PAGE', 'PC', 'system', 'icon-app', 1785596430, 9, 1785596430, 'admin', 'admin', 'Y', NULL),
	('archMenu0801', 'Hm9uvjSnAwsJCp4y', '组织架构', 'architecture:manage', '/architecture', 'PAGE', 'PC', 'system', 'icon-team', 1787149734, 8, 1787149734, 'admin', 'admin', 'Y', NULL),
	('billingCatPage01', 'Hm9uvjSnAwsJCp4y', '账单分类管理', 'billing:category', '/billing-category', 'PAGE', 'PC', 'system', 'icon-appstore', 1789814907, 11, 1789814907, 'admin', 'admin', 'Y', NULL),
	('blogArtPage0801', 'blogMenu0801', '文章管理', 'blog:article', '/blog/article', 'PAGE', 'PC', 'system', 'icon-file-text', 1787496104, 1, 1787496104, 'admin', 'admin', 'Y', NULL),
	('blogCmtPage0801', 'blogMenu0801', '评论管理', 'blog:comment', '/blog/comment', 'PAGE', 'PC', 'system', 'icon-comment', 1787496104, 2, 1787496104, 'admin', 'admin', 'Y', NULL),
	('blogMenu0801', NULL, '博客管理', 'blog:manage', NULL, 'MENU', 'PC', 'system', 'icon-book', 1787496104, 90, 1787496104, 'admin', 'admin', 'Y', NULL),
	('cI194iDKuhG5iRxk', 'wvvniubmxiWKrW8K', '飞机', NULL, '/3d/earth/plane', 'PAGE', 'PC', 'system', NULL, 1781356371, 3, NULL, NULL, NULL, 'Y', NULL),
	('DPbpppk3f4zVEEh_', 'Hm9uvjSnAwsJCp4y', '快码维护', NULL, '/quick/code', 'PAGE', 'PC', 'system', NULL, 1770824638, 3, NULL, NULL, NULL, 'Y', NULL),
	('fileMgmtMenu0801', 'Hm9uvjSnAwsJCp4y', '文件管理', 'file:manage', '/file', 'PAGE', 'PC', 'system', 'icon-folder', 1785588014, 7, 1785588014, 'admin', 'admin', 'Y', NULL),
	('HjqelqKioCBB8LMp', NULL, '日常应用', NULL, NULL, 'MENU', 'PC', 'system', NULL, 1770907986, 3, NULL, NULL, NULL, 'Y', NULL),
	('Hm9uvjSnAwsJCp4y', NULL, '系统管理', NULL, NULL, 'MENU', 'PC,APP,MINI_PROGRAM', 'system', NULL, 1770438117, 2, NULL, NULL, NULL, 'Y', NULL),
	('KsniiJQ79-kUuvQL', 'Hm9uvjSnAwsJCp4y', '员工管理', NULL, '/employee', 'PAGE', 'PC', 'system', NULL, 1786054604, 14, NULL, NULL, NULL, 'Y', NULL),
	('P0vMv8DaFLJL2Ji0', NULL, '首页', NULL, '/', 'PAGE', 'PC', 'system', NULL, 1770960275, 1, NULL, NULL, NULL, 'Y', NULL),
	('perm_app_manage', 'appMgmtMenu0801', '应用/版本管理', 'app:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 22, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_architecture_create', 'archMenu0801', '新增架构', 'architecture:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 13, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_architecture_delete', 'archMenu0801', '删除架构', 'architecture:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 15, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_architecture_update', 'archMenu0801', '编辑架构', 'architecture:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 14, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_architecture_users_assign', 'archMenu0801', '管理架构成员', 'architecture:users:assign', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 16, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_audit_manage', 'ykHaZm9Ini-2yxJi', '审核模板管理', 'audit:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 20, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_billing_category_create', 'billingCatPage01', '新增账单分类', 'billing:category:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1789814907, 2, 1789814907, 'admin', 'admin', 'Y', NULL),
	('perm_billing_category_delete', 'billingCatPage01', '删除账单分类', 'billing:category:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1789814907, 4, 1789814907, 'admin', 'admin', 'Y', NULL),
	('perm_billing_category_manage', 'billingCatPage01', '账单分类管理', 'billing:category:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1789814676, 1, 1789815220, NULL, NULL, 'Y', NULL),
	('perm_billing_category_update', 'billingCatPage01', '编辑账单分类', 'billing:category:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1789814907, 3, 1789814907, 'admin', 'admin', 'Y', NULL),
	('perm_billing_create', '19qnI_V3I09Q6dvI', '新增账单', 'billing:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 17, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_billing_delete', '19qnI_V3I09Q6dvI', '删除账单', 'billing:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 19, 1787587142, NULL, NULL, 'Y', '{}'),
	('perm_billing_update', '19qnI_V3I09Q6dvI', '编辑账单', 'billing:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 18, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_blog_admin', 'blogArtPage0801', '博客后台管理', 'blog:admin', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 23, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_category_manage', 'Hm9uvjSnAwsJCp4y', '分类管理', 'category:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787580801, 15, 1787586592, NULL, NULL, 'Y', NULL),
	('perm_employee_create', 'KsniiJQ79-kUuvQL', '创建员工', 'employee:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787990258, 1, 1787990258, NULL, NULL, 'Y', NULL),
	('perm_employee_delete', 'KsniiJQ79-kUuvQL', '删除员工', 'employee:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787990258, 2, 1787990258, NULL, NULL, 'Y', NULL),
	('perm_employee_manage', 'KsniiJQ79-kUuvQL', '员工管理', 'employee:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1794837552, 3, 1794837552, NULL, NULL, 'Y', NULL),
	('perm_employee_update', 'KsniiJQ79-kUuvQL', '更新员工信息', 'employee:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787990258, 4, 1787990258, NULL, NULL, 'Y', NULL),
	('perm_quickCode_manage', 'DPbpppk3f4zVEEh_', '快码维护', 'quickCode:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 21, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_create', '4bR0TaI7MX9mGkm3', '新增资源', 'resource:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 7, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_delete', '4bR0TaI7MX9mGkm3', '删除资源', 'resource:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 9, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_module_create', '9IX2UlfziWvzV4Ey', '新增资源模块', 'resource-module:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 10, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_module_delete', '9IX2UlfziWvzV4Ey', '删除资源模块', 'resource-module:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 12, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_module_update', '9IX2UlfziWvzV4Ey', '编辑资源模块', 'resource-module:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 11, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_resource_update', '4bR0TaI7MX9mGkm3', '编辑资源', 'resource:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 8, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_role_api_permission_assign', 'pOW9IRPPLD2WTNk1', '分配接口权限', 'role:api-permission:assign', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787581815, 2000, 1787586592, NULL, NULL, 'Y', NULL),
	('perm_role_create', 'pOW9IRPPLD2WTNk1', '创建角色', 'role:create', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 2, 1787586669, NULL, NULL, 'Y', '{"description":"允许调用 POST /api/role/create 创建角色"}'),
	('perm_role_delete', 'pOW9IRPPLD2WTNk1', '删除角色', 'role:delete', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 4, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_role_resource_assign', 'pOW9IRPPLD2WTNk1', '角色授权资源', 'role:resource:assign', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 5, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_role_update', 'pOW9IRPPLD2WTNk1', '编辑角色', 'role:update', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 3, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_role_users_assign', 'pOW9IRPPLD2WTNk1', '角色绑定用户', 'role:users:assign', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 6, 1787579563, NULL, NULL, 'Y', NULL),
	('perm_user_manage', '9C1vsoMOsMy9EtsY', '用户管理', 'user:manage', NULL, 'ELEMENT', 'PC', 'system', NULL, 1787579563, 1, 1787579563, NULL, NULL, 'Y', NULL),
	('pOW9IRPPLD2WTNk1', 'Hm9uvjSnAwsJCp4y', '角色管理', NULL, '/auth/role', 'PAGE', 'PC', 'system', NULL, 1770444330, 2, NULL, NULL, NULL, 'Y', NULL),
	('qmTarovqzC2i3PSe', 'wvvniubmxiWKrW8K', '地球', NULL, '/3d/earth', 'PAGE', 'PC', 'system', NULL, 1781356371, 2, NULL, NULL, NULL, 'Y', NULL),
	('res_api_permission', 'Hm9uvjSnAwsJCp4y', '接口权限管理', NULL, '/apiPermission', 'PAGE', 'PC', 'system', NULL, 1787586946, 4, 1787586946, NULL, NULL, 'Y', NULL),
	('vZUFucZiaLBf6mQX', '4bR0TaI7MX9mGkm3', '添加菜单按钮', 'menu:btn:add', NULL, 'ELEMENT', 'PC', 'system', NULL, 1770438117, 1, NULL, NULL, NULL, 'Y', NULL),
	('wvvniubmxiWKrW8K', NULL, '数字孪生', NULL, NULL, 'MENU', 'PC', 'system', NULL, 1781344711, 5, NULL, NULL, NULL, 'Y', NULL),
	('ykHaZm9Ini-2yxJi', 'Hm9uvjSnAwsJCp4y', '审核', NULL, '/audit', 'PAGE', 'PC', 'system', NULL, 1786054604, 12, NULL, NULL, NULL, 'Y', NULL),
	('zInyIHNo_ZfnXjvq', NULL, '扫码', NULL, NULL, 'MENU', 'PC', 'MOBILE', NULL, 1786054604, 1, NULL, NULL, NULL, 'Y', NULL),
	('ZiwxJiljADDVV6oy', 'Hm9uvjSnAwsJCp4y', '家庭管理', NULL, '/family', 'PAGE', 'PC', 'system', NULL, 1770960275, 6, NULL, NULL, NULL, 'Y', NULL);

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

-- 正在导出表  itv_all.resource_module 的数据：~1 rows (大约)
INSERT IGNORE INTO `resource_module` (`id`, `name`, `system`, `description`, `create_time`, `update_time`, `create_user`) VALUES
	('jG7Neq0Llbl9GWt1', '移动端', 'MOBILE', '移动端', 1787055224, 1787055224, 'annod');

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

-- 正在导出表  itv_all.role 的数据：~4 rows (大约)
INSERT IGNORE INTO `role` (`id`, `role_name`, `system`, `role_type`, `description`, `create_time`, `create_user`, `update_time`, `update_user`, `enabled`) VALUES
	('5fRA9zDxQ6IjEo1T', '__e2e_test__', 'system', 'NORMAL', NULL, 1787581984, NULL, NULL, NULL, 'Y'),
	('aFbMruqv-jA00C2g', '副主席', 'system', 'NORMAL', '副主席', 1770432137, 'annod', NULL, NULL, 'Y'),
	('glyu3E_zhot20Aoc', '省长', 'system', 'ADMIN', '省长', 1770468011, 'annod', 1787498537, NULL, 'Y'),
	('oprsZkzJ7GSx_Dpk', '主席', 'system', 'ADMIN', NULL, 1770432117, 'annod', NULL, NULL, 'Y');

-- 导出  表 itv_all.role_api_permission 结构
CREATE TABLE IF NOT EXISTS `role_api_permission` (
  `role_id` varchar(64) NOT NULL COMMENT '角色ID',
  `permission_code` varchar(100) NOT NULL COMMENT '接口权限码（与 @RequirePermission 一致）',
  `create_time` int(10) unsigned DEFAULT NULL COMMENT '授权时间',
  `create_user` varchar(100) DEFAULT NULL COMMENT '授权人ID',
  PRIMARY KEY (`role_id`,`permission_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci COMMENT='角色接口权限绑定（独立于菜单资源授权）';

-- 正在导出表  itv_all.role_api_permission 的数据：~8 rows (大约)
INSERT IGNORE INTO `role_api_permission` (`role_id`, `permission_code`, `create_time`, `create_user`) VALUES
	('glyu3E_zhot20Aoc', 'billing:category:create', 1789814907, 'admin'),
	('glyu3E_zhot20Aoc', 'billing:category:delete', 1789814907, 'admin'),
	('glyu3E_zhot20Aoc', 'billing:category:manage', 1789814907, 'admin'),
	('glyu3E_zhot20Aoc', 'billing:category:update', 1789814907, 'admin'),
	('glyu3E_zhot20Aoc', 'category:manage', 1787582461, 'annod'),
	('glyu3E_zhot20Aoc', 'quickCode:manage', 1787582461, 'annod'),
	('glyu3E_zhot20Aoc', 'role:create', 1787582461, 'annod'),
	('glyu3E_zhot20Aoc', 'user:manage', 1787582461, 'annod');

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

-- 正在导出表  itv_all.role_resource 的数据：~3 rows (大约)
INSERT IGNORE INTO `role_resource` (`id`, `role_id`, `resource_ids`, `element_ids`, `create_time`, `create_user`) VALUES
	('H1Dr_EiwRaVfmUyu', 'oprsZkzJ7GSx_Dpk', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_,fileMgmtMenu0801,appMgmtMenu0801,archMenu0801,blogMenu0801,blogArtPage0801,blogCmtPage0801,billingCatPage01', '', 1770853947, NULL),
	('jm106LLJUnn_D_Eq', 'aFbMruqv-jA00C2g', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_', 'vZUFucZiaLBf6mQX', 1770462236, NULL),
	('Zd4FeCPWqwN-Xc2A', 'glyu3E_zhot20Aoc', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_,19qnI_V3I09Q6dvI,9C1vsoMOsMy9EtsY,ZiwxJiljADDVV6oy,aL7-QK9RkJK9IR99,wpqULHd4wDNwm_62,ruLTFu0uqNb9sITA,79SbT6KED4clQrRQ,qmTarovqzC2i3PSe,cI194iDKuhG5iRxk,fileMgmtMenu0801,appMgmtMenu0801,9IX2UlfziWvzV4Ey,archMenu0801,ykHaZm9Ini-2yxJi,P0vMv8DaFLJL2Ji0,res_api_permission,billingCatPage01', 'vZUFucZiaLBf6mQX,8ki4qB_qoVdFT2n6', 1770478779, NULL);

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

-- 正在导出表  itv_all.user 的数据：~27 rows (大约)
INSERT IGNORE INTO `user` (`id`, `user_code`, `mobile`, `create_time`, `update_time`, `pwd`, `enabled`, `avatar`, `name`, `nickname`, `app_refresh_token`) VALUES
	('69aPXEG5d6IH3_2m', 'zhangwei', '13864295713', 1770532887, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '田丹丹', '田丹丹', NULL),
	('8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', 'admin3', '15018499450', 0, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '潘雨欣', '小雨欣', NULL),
	('9fFBlumdne3OonzX', 'nxm', '13434325397', 1770471392, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '苏亮', '小亮', NULL),
	('ab254513-d6cb-4613-bcee-bc79ef016b6a', 'admin2', '15018499456', 1770532887, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '孙瑶', '小瑶', NULL),
	('annod', 'admin', '15018499455', 1770431812, 1789050004, 'e184f3b95aec8e38c61206328fe36290', 'Y', '/api/file/perm-stream/FB1CCqElxvXRLAnV', '大哥', '大哥', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFubm9kIiwidXNlckNvZGUiOiJhZG1pbiIsIm1vYmlsZSI6ImFkbWluIiwidG9rZW5UeXBlIjoicmVmZXJzaFRva2VuIiwiaWF0IjoxNzk0ODI4NzE1LCJleHAiOjE4MjU5MzI3MTV9.9bmST5E8pXda3dhEdHf9PisReJJuFH9FMQOo40iK5pI'),
	('aS5dFgH8JjKlZxCv', 'yangli', '18927465038', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '韩洋', '阿洋', NULL),
	('be3327c7-fc6d-4d15-b988-8d81bda5f2ec', 'admin4', '15018499451', 0, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '肖建华', '小建华', NULL),
	('bN2cXmZ7AsDfGhJk', 'wanghao', '18730492856', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '梁明轩', '梁明轩', NULL),
	('bV6cCxXzZaAsSdDf', 'hejing', '18830492756', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '叶丹丹', '阿丹丹', NULL),
	('cV2bNnMmLlKkJjHh', 'sunqi', '15039284765', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '沈明轩', '沈明轩', NULL),
	('cX8zZaAsSdDfFgGh', 'xiehao', '15392847601', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '吴芳', '吴芳', NULL),
	('fM0aKpL9QwErTyUi', 'lixue', '15927384601', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '吕诗涵', '阿诗涵', NULL),
	('IfYMB7HCB7E_dxQ0', 'swagfinal1787329021', '1981787329021', 1787329021, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'N', NULL, NULL, NULL, NULL),
	('K2s_nVYjMy4I2G9T', 'swagtest1787328907', '1991787328907', 1787328907, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'N', NULL, NULL, NULL, NULL),
	('lK8jHhGgFfDdSsAa', 'zhouyan', '15840293761', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '杨欣', '杨欣', NULL),
	('mB5vCcxXzZaAsSdD', 'linmei', '15192837465', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '陆丽华', '陆丽华', NULL),
	('mN7bVcX9ZzAaSsDd', 'huangtao', '17639028475', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '杨波', '杨波', NULL),
	('nM4bVvCcXxZzAaSs', 'gaofei', '13758294601', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '苏明轩', '苏明轩', NULL),
	('oP9iUuYyTtRrEeWw', 'wujie', '18273649058', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '钟子涵', '小子涵', NULL),
	('pO6iUyT4RrEeWwQq', 'zhaomin', '13482756901', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '张思远', '张思远', NULL),
	('qW3eRtY5UuIoPaSd', 'chenjing', '13658102947', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '潘明', '阿明', NULL),
	('vB3nMmLlKkJjHhGg', 'huzhiyuan', '18640293857', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '叶雪梅', '叶雪梅', NULL),
	('vC7xXzZaAsSdDfFg', 'zhengyu', '13582749063', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '潘雅静', '小雅静', NULL),
	('xQ1wEeRrTtYyUuIi', 'xumeng', '13928475601', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '崔翔', '崔翔', NULL),
	('xZ9aAsSdDfFgGhHj', 'songyang', '18473629058', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '李冬', '李冬', NULL),
	('zA0sSdDfFgGhHjJk', 'tangning', '13692847503', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '金欣', '小欣', NULL),
	('zX4cVbN6MmLkJhGf', 'liuyang', '15290384761', 1700000000, 1787366960, 'e184f3b95aec8e38c61206328fe36290', 'Y', NULL, '谢华', '小华', NULL);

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

-- 正在导出表  itv_all.user_info 的数据：~3 rows (大约)
INSERT IGNORE INTO `user_info` (`user_code`, `id`, `user_phone`, `avatar`, `user_id`) VALUES
	('admin2', 'e04ed31f-113c-4d5f-97b2-aad0eff4f246', '150184994552', '', 'ab254513-d6cb-4613-bcee-bc79ef016b6a'),
	('admin3', 'e9daaaf4-776a-4e81-a4c8-60862a9c7b46', '15018499450', '', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b'),
	('admin4', 'ed67373d-d033-4bd3-8619-97befd6d1578', '15018499451', '', 'be3327c7-fc6d-4d15-b988-8d81bda5f2ec');

-- 导出  表 itv_all.user_role 结构
CREATE TABLE IF NOT EXISTS `user_role` (
  `id` varchar(255) NOT NULL,
  `user_id` varchar(100) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1787150466,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.user_role 的数据：~16 rows (大约)
INSERT IGNORE INTO `user_role` (`id`, `user_id`, `role_id`, `create_time`, `create_user`) VALUES
	('_Ua-FWqG2VREpBKu', 'aS5dFgH8JjKlZxCv', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('6Xa1my3lOKgPcGWl', 'bV6cCxXzZaAsSdDf', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('DMDrQi9J7iEqGpxd', '9fFBlumdne3OonzX', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('EoRTXDbQWyhAzXee', 'cX8zZaAsSdDfFgGh', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('ew_5W4OlZfJ4JPwD', 'oP9iUuYyTtRrEeWw', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('fEXxfyVt_MV21__7', 'ab254513-d6cb-4613-bcee-bc79ef016b6a', 'glyu3E_zhot20Aoc', 1785842528, NULL),
	('jfxiPuHWTPhbBxFt', 'cV2bNnMmLlKkJjHh', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('mM2_bV4o7az5GFbd', 'xZ9aAsSdDfFgGhHj', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('rIxiwyWslXqAss74', 'mB5vCcxXzZaAsSdD', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('RJus4JBQ1A3utesq', 'fM0aKpL9QwErTyUi', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('Sj2StwgrAoHyQMpC', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', 'glyu3E_zhot20Aoc', 1785842528, NULL),
	('U0OB1OfoqgZ-zNiL', '69aPXEG5d6IH3_2m', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('uE8mq_HlIMaZKdPi', 'bN2cXmZ7AsDfGhJk', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('ur_annod_xi01', 'annod', 'oprsZkzJ7GSx_Dpk', 1787498381, NULL),
	('xZhzrz5M7LD58Sy7', 'mN7bVcX9ZzAaSsDd', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('YVAvBQVeGvbWMPht', 'annod', 'glyu3E_zhot20Aoc', 1772022781, '9fFBlumdne3OonzX');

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

-- 正在导出表  itv_all.user_wrong_question 的数据：~0 rows (大约)

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
