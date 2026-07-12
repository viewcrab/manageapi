-- --------------------------------------------------------
-- 主机:                           127.0.0.1
-- 服务器版本:                        12.1.2-MariaDB - MariaDB Server
-- 服务器操作系统:                      Win64
-- HeidiSQL 版本:                  12.15.0.7171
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

-- 导出  表 itv_all.billing 结构
CREATE TABLE IF NOT EXISTS `billing` (
  `id` varchar(36) NOT NULL,
  `value` decimal(10,2) NOT NULL,
  `platform` varchar(50) NOT NULL,
  `billingType` varchar(50) NOT NULL,
  `type` varchar(50) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `lat` double DEFAULT NULL,
  `user_id` varchar(255) NOT NULL,
  `billing_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  `billing_desc` varchar(500) DEFAULT NULL,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `update_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.billing 的数据：~3 rows (大约)
REPLACE INTO `billing` (`id`, `value`, `platform`, `billingType`, `type`, `address`, `lng`, `lat`, `user_id`, `billing_time`, `billing_desc`, `enabled`, `update_time`) VALUES
	('50c9f9c3-de58-417f-815a-9d1b6b55ad34', 12.20, 'jd', 'LEARN', 'OUTPUT', NULL, NULL, NULL, 'annod', 1769961600, NULL, 'Y', 1770954630),
	('becf650a-01ba-4064-b455-b184d322ac29', 50.20, 'jd', 'DOCTOR', 'OUTPUT', NULL, NULL, NULL, 'annod', 1769961600, NULL, 'Y', 1771077664),
	('e26cc0c8-528d-456a-bf27-02d2717fb102', 16000.00, '', '', 'INPUT', NULL, NULL, NULL, 'annod', 1771082663, '工资', 'Y', 1771077664);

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
REPLACE INTO `category` (`id`, `pid`, `label`, `value`, `icon`, `desc`, `create_time`, `update_time`, `path`) VALUES
	(1, NULL, '集团', 'company', NULL, NULL, 0, 0, NULL),
	(2, 1, '广东子公司', 'gdcompany', NULL, NULL, 0, 0, NULL),
	(3, 1, '北京子公司', 'bjcompany', NULL, NULL, 0, 0, NULL),
	(4, NULL, '大连集团', 'companydy', NULL, NULL, 0, 0, NULL),
	(5, NULL, '小集团', 'companyxie', NULL, '小集团', 0, 0, 'companyxie'),
	(6, NULL, '宇宙集团', 'companyday', NULL, '宇宙集团', 0, 0, 'companyday'),
	(7, NULL, '星辰未来集团', 'XF-Group', NULL, '宇宙集团', 0, 0, 'XF-Group'),
	(8, NULL, '鸿图伟业集团', 'HW-Group', NULL, '鸿图伟业集团', 1767163658, 1767163658, 'HW-Group');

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
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882184,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1772882184,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.chat_messages 的数据：~36 rows (大约)
REPLACE INTO `chat_messages` (`id`, `sender`, `sender_name`, `receiver`, `receiver_name`, `content`, `isRead`, `message_type`, `create_time`, `update_time`) VALUES
	('03d77133-65f7-43b7-8b4f-b4feb197a721', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '32132131', 0, 'NORMAL', 1772292141, 1772292141),
	('0b951ebc-c839-4e64-a8f5-a0807f67637b', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '4324324', 0, 'NORMAL', 1772292573, 1772292573),
	('18ae6fbd-2290-4bf4-8d38-e2a09b2ad367', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'sadasd', 0, 'NORMAL', 1772293041, 1772293041),
	('210b8e54-8498-4b1c-a193-beb34b462e77', 'nxm', 'nxm', 'annod', '小哥', '432432', 0, 'NORMAL', 1772290766, 1772290766),
	('23523868-7d4c-4a6c-8c63-ede8b91caae6', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'webs', 0, 'NORMAL', 1772293305, 1772293305),
	('2d201a91-c5ce-469f-a376-9be85d6cc220', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '2432432', 0, 'NORMAL', 1772292192, 1772292192),
	('3bd51e52-e621-4919-8f77-83d262754583', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'AVX', 0, 'NORMAL', 1772292684, 1772292684),
	('3c70e070-bb47-4abe-a453-1c9200b8a82d', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '432432', 0, 'NORMAL', 1772292684, 1772292684),
	('4265b4b0-7c7c-46a3-85df-e7a4bb1e45c3', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '完五公分', 0, 'NORMAL', 1772292684, 1772292684),
	('43fddb52-272c-434e-ad49-819323fc9eaa', 'zhangwei', 'zhangwei', '69aPXEG5d6IH3_2m', '张伟 ', '1122112', 0, 'NORMAL', 1772289173, 1772289173),
	('446df137-025c-47a6-8fff-3c8fa6730573', 'nxm', 'nxm', 'admin', '小哥', '321321', 0, 'NORMAL', 1772285136, 1772285136),
	('45a84941-2daa-4c02-afd5-866f200dd270', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '321321', 0, 'NORMAL', 1772292684, 1772292684),
	('45bc578f-8c57-4c35-a4c4-f5c8c78b4c22', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '324324324', 0, 'NORMAL', 1772292684, 1772292684),
	('4c8f8b38-95b6-44cf-9720-5424a7ce9bb1', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '321321', 0, 'NORMAL', 1772291918, 1772291918),
	('53f72950-70de-48bf-85d0-489a92dd23bf', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '3213213', 0, 'NORMAL', 1772293273, 1772293273),
	('5877cf75-8c49-43de-b4ca-9cc63de31dc6', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '3432423', 0, 'NORMAL', 1772292192, 1772292192),
	('5cc22b65-b0d5-4462-864e-b90391f3f3bf', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '213213', 0, 'NORMAL', 1772292684, 1772292684),
	('5e658e3f-6be4-4ecb-abcb-9691b54d6537', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '4324324324', 0, 'NORMAL', 1772292573, 1772292573),
	('607256d5-4513-4fb6-b8dd-c37f4b002a7c', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'wq', 0, 'NORMAL', 1772292684, 1772292684),
	('650da58a-cdc3-43df-af0a-949fb98a5e56', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '4324324', 0, 'NORMAL', 1772291305, 1772291305),
	('798eeef4-3c54-4623-be68-0e08a2368e91', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'webs', 0, 'NORMAL', 1772293305, 1772293305),
	('7b4a5885-06e5-4e31-af0e-85d288a9e9ef', 'admin', 'admin', '9fFBlumdne3OonzX', '宁大妈', 'ewrewr32432', 0, 'NORMAL', 1772290766, 1772290766),
	('7b972069-37c9-4370-8626-f643bcd6b577', 'zhangwei', 'zhangwei', 'annod', '小哥', '324324', 0, 'NORMAL', 1772287674, 1772287674),
	('810e50b5-a766-433b-ab49-2765327f8098', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '321321', 0, 'NORMAL', 1772293196, 1772293196),
	('94658181-b5e9-4e6a-8930-f1a0e09434ec', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '432432', 0, 'NORMAL', 1772291305, 1772291305),
	('a255bc22-d3b4-4125-9310-bd12b3856a58', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '321321', 0, 'NORMAL', 1772292011, 1772292011),
	('ac37955f-b5dd-403f-86e3-3160afb18aa6', 'nxm', 'nxm', 'annod', '小哥', '4324324324', 0, 'NORMAL', 1772291152, 1772291152),
	('afea5c79-7986-4ec5-a35f-eda245879d7e', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '321321321', 0, 'NORMAL', 1772291918, 1772291918),
	('b36aaffe-cd61-4dcf-962b-d4be0de9b080', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '321321', 0, 'NORMAL', 1772291305, 1772291305),
	('b52f7961-5eff-413b-a126-792d8428d573', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', 'AS', 0, 'NORMAL', 1772293305, 1772293305),
	('d4bd67d7-2030-4c53-b44f-0cfb9d15bcdf', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'AVX', 0, 'NORMAL', 1772293041, 1772293041),
	('d6e8c3b0-2271-437b-8a5c-14768908a3f6', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '无法放弃反对鬼地方', 0, 'NORMAL', 1772292684, 1772292684),
	('db3f512d-a34c-4b4d-8197-e9759c6fb663', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '1321321', 0, 'NORMAL', 1772291305, 1772291305),
	('f406ae97-4636-45cf-9b03-c620d1fb3475', '9fFBlumdne3OonzX', '宁大妈', 'annod', '小哥', '3213213', 0, 'NORMAL', 1772293305, 1772293305),
	('f456cc0b-806a-4928-aa97-1470c58a5018', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', '4324324', 0, 'NORMAL', 1772293305, 1772293305),
	('fe75c169-325e-4676-810b-48d3bdb5634d', 'annod', '小哥', '9fFBlumdne3OonzX', '宁大妈', 'dsad', 0, 'NORMAL', 1772293164, 1772293164);

-- 导出  表 itv_all.exam_answer 结构
CREATE TABLE IF NOT EXISTS `exam_answer` (
  `id` varchar(36) NOT NULL,
  `record_id` varchar(255) NOT NULL,
  `question_id` varchar(255) NOT NULL,
  `answer` text DEFAULT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `is_correct` tinyint(4) DEFAULT NULL,
  `grader_id` varchar(255) DEFAULT NULL,
  `grade_time` bigint(20) DEFAULT NULL,
  `comment` text DEFAULT NULL,
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  `option_order` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`option_order`)),
  PRIMARY KEY (`id`),
  KEY `FK_b1bc11c27949eb27e9574fc1137` (`record_id`),
  KEY `FK_d0516c0dcb58d91fa62b174a703` (`question_id`),
  CONSTRAINT `FK_b1bc11c27949eb27e9574fc1137` FOREIGN KEY (`record_id`) REFERENCES `exam_record` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_d0516c0dcb58d91fa62b174a703` FOREIGN KEY (`question_id`) REFERENCES `question` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.exam_answer 的数据：~0 rows (大约)

-- 导出  表 itv_all.exam_paper 结构
CREATE TABLE IF NOT EXISTS `exam_paper` (
  `id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `total_score` decimal(8,2) NOT NULL DEFAULT 100.00,
  `pass_score` decimal(8,2) NOT NULL DEFAULT 60.00,
  `time_limit` int(11) DEFAULT NULL,
  `is_question_random` tinyint(4) NOT NULL DEFAULT 0,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  `create_user_code` varchar(50) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.exam_paper 的数据：~0 rows (大约)

-- 导出  表 itv_all.exam_paper_question 结构
CREATE TABLE IF NOT EXISTS `exam_paper_question` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(255) NOT NULL,
  `question_id` varchar(255) NOT NULL,
  `sort` int(11) NOT NULL DEFAULT 0,
  `score` decimal(5,2) NOT NULL,
  `section_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_e61c03e39a04e5897ea97c8e2e2` (`paper_id`),
  KEY `FK_b0c18463a5d4dafd8f467d6c965` (`question_id`),
  KEY `FK_a6557b9aca51cffe36fea6ab1f2` (`section_id`),
  CONSTRAINT `FK_a6557b9aca51cffe36fea6ab1f2` FOREIGN KEY (`section_id`) REFERENCES `exam_paper_section` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_b0c18463a5d4dafd8f467d6c965` FOREIGN KEY (`question_id`) REFERENCES `question` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_e61c03e39a04e5897ea97c8e2e2` FOREIGN KEY (`paper_id`) REFERENCES `exam_paper` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.exam_paper_question 的数据：~0 rows (大约)

-- 导出  表 itv_all.exam_paper_section 结构
CREATE TABLE IF NOT EXISTS `exam_paper_section` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(255) NOT NULL,
  `title` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `type` varchar(20) NOT NULL,
  `sort` int(11) NOT NULL DEFAULT 0,
  `score_per_question` decimal(5,2) NOT NULL DEFAULT 1.00,
  PRIMARY KEY (`id`),
  KEY `FK_fb46b64a8627effea52048ef5ab` (`paper_id`),
  CONSTRAINT `FK_fb46b64a8627effea52048ef5ab` FOREIGN KEY (`paper_id`) REFERENCES `exam_paper` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.exam_paper_section 的数据：~0 rows (大约)

-- 导出  表 itv_all.exam_record 结构
CREATE TABLE IF NOT EXISTS `exam_record` (
  `id` varchar(36) NOT NULL,
  `paper_id` varchar(255) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `start_time` bigint(20) NOT NULL,
  `end_time` bigint(20) DEFAULT NULL,
  `total_score` decimal(8,2) DEFAULT NULL,
  `status` enum('IN_PROGRESS','SUBMITTED','GRADING','COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS',
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_34cd98bed36d589c895bb3b0137` (`paper_id`),
  CONSTRAINT `FK_34cd98bed36d589c895bb3b0137` FOREIGN KEY (`paper_id`) REFERENCES `exam_paper` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.exam_record 的数据：~0 rows (大约)

-- 导出  表 itv_all.family 结构
CREATE TABLE IF NOT EXISTS `family` (
  `id` varchar(255) NOT NULL,
  `family_name` varchar(100) NOT NULL,
  `ownerId` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  PRIMARY KEY (`id`),
  KEY `FK_5dc3f0d6fc1d54fd5ca70fca5bf` (`ownerId`),
  CONSTRAINT `FK_5dc3f0d6fc1d54fd5ca70fca5bf` FOREIGN KEY (`ownerId`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.family 的数据：~1 rows (大约)
REPLACE INTO `family` (`id`, `family_name`, `ownerId`, `avatar`, `desc`, `create_time`, `update_time`) VALUES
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
  `applied_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  `approved_time` int(10) unsigned DEFAULT NULL,
  `rejected_time` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_6ebf3587c2490a15a8a522ab493` (`familyId`),
  KEY `FK_3562f33f65550c291c984f6f116` (`userId`),
  CONSTRAINT `FK_3562f33f65550c291c984f6f116` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_6ebf3587c2490a15a8a522ab493` FOREIGN KEY (`familyId`) REFERENCES `family` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.family_member 的数据：~25 rows (大约)
REPLACE INTO `family_member` (`id`, `familyId`, `userId`, `status`, `role`, `enabled`, `desc`, `applied_time`, `approved_time`, `rejected_time`) VALUES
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

-- 导出  表 itv_all.question 结构
CREATE TABLE IF NOT EXISTS `question` (
  `id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL,
  `type` enum('JUDGE','SINGLE','MULTI','FILL','ESSAY') NOT NULL DEFAULT 'SINGLE',
  `content` text DEFAULT NULL,
  `answer` text DEFAULT NULL,
  `score` decimal(5,2) NOT NULL DEFAULT 1.00,
  `analysis` text DEFAULT NULL,
  `difficulty` enum('EASY','MEDIUM','HARD') NOT NULL DEFAULT 'MEDIUM',
  `category_id` varchar(255) DEFAULT NULL,
  `is_options_random` tinyint(4) NOT NULL DEFAULT 0,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  `create_user_code` varchar(50) NOT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.question 的数据：~1 rows (大约)
REPLACE INTO `question` (`id`, `title`, `type`, `content`, `answer`, `score`, `analysis`, `difficulty`, `category_id`, `is_options_random`, `enabled`, `create_time`, `update_time`, `create_user_code`, `options`) VALUES
	('3dcae0f8-4451-43fd-9687-557117c23c47', '单选题', 'SINGLE', '单选题单选题单选题单选题单选题单选题', 'A', 2.00, '10', 'MEDIUM', NULL, 0, 'Y', 1770995237, 1771086612, 'annod', NULL);

-- 导出  表 itv_all.question_category 结构
CREATE TABLE IF NOT EXISTS `question_category` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `sort` int(11) NOT NULL DEFAULT 0,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `create_time` bigint(20) NOT NULL,
  `update_time` bigint(20) NOT NULL,
  `create_user_code` varchar(50) NOT NULL,
  `mpath` varchar(255) DEFAULT '',
  `parentId` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_0ca20cf5680780a9697e38f1be0` (`parentId`),
  CONSTRAINT `FK_0ca20cf5680780a9697e38f1be0` FOREIGN KEY (`parentId`) REFERENCES `question_category` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.question_category 的数据：~0 rows (大约)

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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.quick_code 的数据：~8 rows (大约)
REPLACE INTO `quick_code` (`id`, `pid`, `label`, `value`, `path`, `icon`, `desc`, `create_time`, `update_time`, `group_code`) VALUES
	(13, NULL, '京东', 'jd', 'jd', NULL, NULL, 1770908924, 1770908924, 'platform'),
	(14, NULL, '淘宝', 'taobao', 'taobao', NULL, NULL, 1770908939, 1770908939, 'platform'),
	(15, NULL, '阿里巴巴', '1688', '1688', NULL, NULL, 1770908959, 1770908959, 'platform'),
	(16, NULL, '抖音', 'titok', 'titok', NULL, NULL, 1770908981, 1770908981, 'platform'),
	(17, NULL, '教育', 'LEARN', 'LEARN', NULL, NULL, 1770909120, 1770909120, 'BILLING_TYPE'),
	(18, NULL, '医疗', 'DOCTOR', 'DOCTOR', NULL, NULL, 1770909208, 1770909208, 'BILLING_TYPE'),
	(19, NULL, '收入', 'INPUT', 'INPUT', NULL, NULL, 1770909351, 1770909351, 'INPUT_OUTPUT'),
	(20, NULL, '支出', 'OUTPUT', 'OUTPUT', NULL, NULL, 1770909374, 1770909374, 'INPUT_OUTPUT');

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
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.quick_code_group 的数据：~3 rows (大约)
REPLACE INTO `quick_code_group` (`id`, `group_label`, `group_value`, `icon`, `desc`, `create_time`, `update_time`) VALUES
	(5, '帐单分类', 'BILLING_TYPE', NULL, NULL, 1767608018, 1770909086),
	(8, '平台', 'PLATFORM', NULL, NULL, 1770908907, 1770909039),
	(9, '收入支出', 'INPUT_OUTPUT', NULL, NULL, 1770909334, 1770909334);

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
  `create_time` int(10) unsigned DEFAULT 1772882184,
  `sort` int(10) unsigned NOT NULL DEFAULT 1,
  `update_time` int(10) unsigned DEFAULT NULL,
  `create_user` varchar(100) DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  `extend` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`extend`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.resource 的数据：~15 rows (大约)
REPLACE INTO `resource` (`id`, `pid`, `resource_name`, `resource_code`, `resource_path`, `type`, `resource_type`, `system`, `icon`, `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`) VALUES
	('19qnI_V3I09Q6dvI', 'HjqelqKioCBB8LMp', '帐单', NULL, '/billing', 'PAGE', 'PC', 'system', NULL, 1770907986, 1, NULL, NULL, NULL, 'Y', NULL),
	('4bR0TaI7MX9mGkm3', 'Hm9uvjSnAwsJCp4y', '菜单管理', NULL, '/menu', 'PAGE', 'PC', 'system', '', 1770438117, 1, NULL, NULL, NULL, 'Y', NULL),
	('8ki4qB_qoVdFT2n6', '4bR0TaI7MX9mGkm3', '编辑', 'menu:btn:edit', NULL, 'ELEMENT', 'PC', 'system', NULL, 1770438117, 2, NULL, NULL, NULL, 'Y', NULL),
	('9C1vsoMOsMy9EtsY', 'Hm9uvjSnAwsJCp4y', '用户管理', NULL, '/auth/user', 'PAGE', 'PC', 'system', NULL, 1770955648, 4, NULL, NULL, NULL, 'Y', NULL),
	('aL7-QK9RkJK9IR99', 'J_k_gzSEfA78v-Tq', '试题', NULL, '/question', 'PAGE', 'PC', 'system', NULL, 1770995409, 1, NULL, NULL, NULL, 'Y', NULL),
	('DPbpppk3f4zVEEh_', 'Hm9uvjSnAwsJCp4y', '快码维护', NULL, '/quick/code', 'PAGE', 'PC', 'system', NULL, 1770824638, 3, NULL, NULL, NULL, 'Y', NULL),
	('HjqelqKioCBB8LMp', NULL, '日常应用', NULL, NULL, 'MENU', 'PC', 'system', NULL, 1770907986, 3, NULL, NULL, NULL, 'Y', NULL),
	('Hm9uvjSnAwsJCp4y', NULL, '系统管理', NULL, NULL, 'MENU', 'PC,APP,MINI_PROGRAM', 'system', NULL, 1770438117, 2, NULL, NULL, NULL, 'Y', NULL),
	('J_k_gzSEfA78v-Tq', NULL, '考试', NULL, NULL, 'MENU', 'PC', 'system', NULL, 1770995409, 4, NULL, NULL, NULL, 'Y', NULL),
	('P0vMv8DaFLJL2Ji0', NULL, '首页', NULL, '/', 'PAGE', 'PC', 'system', NULL, 1770960275, 1, NULL, NULL, NULL, 'Y', NULL),
	('pOW9IRPPLD2WTNk1', 'Hm9uvjSnAwsJCp4y', '角色管理', NULL, '/auth/role', 'PAGE', 'PC', 'system', NULL, 1770444330, 2, NULL, NULL, NULL, 'Y', NULL),
	('ruLTFu0uqNb9sITA', NULL, '通讯', NULL, '/webrtc', 'PAGE', 'PC', 'system', NULL, 1772022376, 1, NULL, NULL, NULL, 'Y', NULL),
	('vZUFucZiaLBf6mQX', '4bR0TaI7MX9mGkm3', '添加菜单按钮', 'menu:btn:add', NULL, 'ELEMENT', 'PC', 'system', NULL, 1770438117, 1, NULL, NULL, NULL, 'Y', NULL),
	('wpqULHd4wDNwm_62', 'J_k_gzSEfA78v-Tq', '试卷', NULL, '/exam/paper', 'PAGE', 'PC', 'system', NULL, 1770995409, 2, NULL, NULL, NULL, 'Y', NULL),
	('ZiwxJiljADDVV6oy', 'Hm9uvjSnAwsJCp4y', '家庭管理', NULL, '/family', 'PAGE', 'PC', 'system', NULL, 1770960275, 5, NULL, NULL, NULL, 'Y', NULL);

-- 导出  表 itv_all.role 结构
CREATE TABLE IF NOT EXISTS `role` (
  `id` varchar(255) NOT NULL,
  `role_name` varchar(100) NOT NULL,
  `system` varchar(50) NOT NULL,
  `role_type` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882184,
  `create_user` varchar(100) DEFAULT NULL,
  `update_time` int(10) unsigned DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  PRIMARY KEY (`id`),
  KEY `FK_2ed7bba61ca83a39c63c236a49a` (`create_user`),
  CONSTRAINT `FK_2ed7bba61ca83a39c63c236a49a` FOREIGN KEY (`create_user`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.role 的数据：~3 rows (大约)
REPLACE INTO `role` (`id`, `role_name`, `system`, `role_type`, `description`, `create_time`, `create_user`, `update_time`, `update_user`, `enabled`) VALUES
	('aFbMruqv-jA00C2g', '副主席', 'system', 'NORMAL', '副主席', 1770432137, 'annod', NULL, NULL, 'Y'),
	('glyu3E_zhot20Aoc', '省长', 'system', 'NORMAL', '省长', 1770468011, 'annod', NULL, NULL, 'Y'),
	('oprsZkzJ7GSx_Dpk', '主席', 'system', 'ADMIN', NULL, 1770432117, 'annod', NULL, NULL, 'Y');

-- 导出  表 itv_all.role_resource 结构
CREATE TABLE IF NOT EXISTS `role_resource` (
  `id` varchar(255) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `resource_ids` text NOT NULL,
  `element_ids` text NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882184,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.role_resource 的数据：~3 rows (大约)
REPLACE INTO `role_resource` (`id`, `role_id`, `resource_ids`, `element_ids`, `create_time`, `create_user`) VALUES
	('H1Dr_EiwRaVfmUyu', 'oprsZkzJ7GSx_Dpk', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_', '', 1770853947, NULL),
	('jm106LLJUnn_D_Eq', 'aFbMruqv-jA00C2g', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_', 'vZUFucZiaLBf6mQX', 1770462236, NULL),
	('Zd4FeCPWqwN-Xc2A', 'glyu3E_zhot20Aoc', '4bR0TaI7MX9mGkm3,pOW9IRPPLD2WTNk1,DPbpppk3f4zVEEh_,19qnI_V3I09Q6dvI,9C1vsoMOsMy9EtsY,ZiwxJiljADDVV6oy,P0vMv8DaFLJL2Ji0,aL7-QK9RkJK9IR99,wpqULHd4wDNwm_62,ruLTFu0uqNb9sITA', 'vZUFucZiaLBf6mQX,8ki4qB_qoVdFT2n6', 1770478779, NULL);

-- 导出  表 itv_all.user 结构
CREATE TABLE IF NOT EXISTS `user` (
  `id` varchar(255) NOT NULL,
  `user_code` char(50) NOT NULL,
  `mobile` char(16) NOT NULL,
  `pwd` varchar(255) NOT NULL,
  `enabled` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `nickname` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1772882182,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_fe0500a8745daeb0ea476dc731` (`user_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.user 的数据：~25 rows (大约)
REPLACE INTO `user` (`id`, `user_code`, `mobile`, `pwd`, `enabled`, `avatar`, `name`, `nickname`, `create_time`, `update_time`) VALUES
	('69aPXEG5d6IH3_2m', 'zhangwei', '13864295713', '13864295713', 'Y', NULL, '张伟 ', '星河漫步', 1770532887, 1770532887),
	('8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b', 'admin3', '15018499450', 'amdin', 'Y', NULL, NULL, NULL, 0, 0),
	('9fFBlumdne3OonzX', 'nxm', '13434325397', 'nxm123456', 'Y', NULL, '宁大妈', '宁大妈', 1770471392, 1770472264),
	('ab254513-d6cb-4613-bcee-bc79ef016b6a', 'admin2', '150184994552', 'amdin', 'Y', NULL, NULL, NULL, 0, 0),
	('annod', 'admin', '15018499455', 'admin', 'Y', NULL, '小哥', '大哥', 1770431812, 1770431812),
	('aS5dFgH8JjKlZxCv', 'yangli', '18927465038', 'hashed_password_placeholder', 'Y', NULL, '杨丽', '樱花奶昔', 1700000000, 1700000000),
	('be3327c7-fc6d-4d15-b988-8d81bda5f2ec', 'admin4', '15018499451', 'amdin', 'N', NULL, NULL, NULL, 0, 1770958528),
	('bN2cXmZ7AsDfGhJk', 'wanghao', '18730492856', 'hashed_password_placeholder', 'Y', NULL, '王浩', '风行千里', 1700000000, 1700000000),
	('bV6cCxXzZaAsSdDf', 'hejing', '18830492756', 'hashed_password_placeholder', 'Y', NULL, '何静', '静水流深', 1700000000, 1700000000),
	('cV2bNnMmLlKkJjHh', 'sunqi', '15039284765', 'hashed_password_placeholder', 'Y', NULL, '孙琦', '青柠气泡', 1700000000, 1700000000),
	('cX8zZaAsSdDfFgGh', 'xiehao', '15392847601', 'hashed_password_placeholder', 'Y', NULL, '谢浩', '浩然正气', 1700000000, 1700000000),
	('fM0aKpL9QwErTyUi', 'lixue', '15927384601', 'hashed_password_placeholder', 'Y', NULL, '李雪', '软糖兔兔', 1700000000, 1700000000),
	('lK8jHhGgFfDdSsAa', 'zhouyan', '15840293761', 'hashed_password_placeholder', 'Y', NULL, '周艳', '薄荷微凉', 1700000000, 1700000000),
	('mB5vCcxXzZaAsSdD', 'linmei', '15192837465', 'hashed_password_placeholder', 'Y', NULL, '林梅', '梅香雪影', 1700000000, 1700000000),
	('mN7bVcX9ZzAaSsDd', 'huangtao', '17639028475', 'hashed_password_placeholder', 'Y', NULL, '黄涛', '铁甲雄狮', 1700000000, 1700000000),
	('nM4bVvCcXxZzAaSs', 'gaofei', '13758294601', 'hashed_password_placeholder', 'Y', NULL, '高飞', '云端骑士', 1700000000, 1700000000),
	('oP9iUuYyTtRrEeWw', 'wujie', '18273649058', 'hashed_password_placeholder', 'Y', NULL, '吴杰', '孤舟蓑笠', 1700000000, 1700000000),
	('pO6iUyT4RrEeWwQq', 'zhaomin', '13482756901', 'hashed_password_placeholder', 'Y', NULL, '赵敏', '夜影流光', 1700000000, 1700000000),
	('qW3eRtY5UuIoPaSd', 'chenjing', '13658102947', 'hashed_password_placeholder', 'Y', NULL, '陈静', '云间小鹿', 1700000000, 1700000000),
	('vB3nMmLlKkJjHhGg', 'huzhiyuan', '18640293857', 'hashed_password_placeholder', 'Y', NULL, '胡志远', '远山行者', 1700000000, 1700000000),
	('vC7xXzZaAsSdDfFg', 'zhengyu', '13582749063', 'hashed_password_placeholder', 'Y', NULL, '郑宇', '宇宙尘埃', 1700000000, 1700000000),
	('xQ1wEeRrTtYyUuIi', 'xumeng', '13928475601', 'hashed_password_placeholder', 'Y', NULL, '徐梦', '梦里花开', 1700000000, 1700000000),
	('xZ9aAsSdDfFgGhHj', 'songyang', '18473629058', 'hashed_password_placeholder', 'Y', NULL, '宋阳', '阳光海岸', 1700000000, 1700000000),
	('zA0sSdDfFgGhHjJk', 'tangning', '13692847503', 'hashed_password_placeholder', 'Y', NULL, '唐宁', '宁静致远', 1700000000, 1700000000),
	('zX4cVbN6MmLkJhGf', 'liuyang', '15290384761', 'hashed_password_placeholder', 'Y', NULL, '刘洋', '雷霆战将', 1700000000, 1700000000);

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
REPLACE INTO `user_info` (`user_code`, `id`, `user_phone`, `avatar`, `user_id`) VALUES
	('admin2', 'e04ed31f-113c-4d5f-97b2-aad0eff4f246', '150184994552', '', 'ab254513-d6cb-4613-bcee-bc79ef016b6a'),
	('admin3', 'e9daaaf4-776a-4e81-a4c8-60862a9c7b46', '15018499450', '', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b'),
	('admin4', 'ed67373d-d033-4bd3-8619-97befd6d1578', '15018499451', '', 'be3327c7-fc6d-4d15-b988-8d81bda5f2ec');

-- 导出  表 itv_all.user_role 结构
CREATE TABLE IF NOT EXISTS `user_role` (
  `id` varchar(255) NOT NULL,
  `user_id` varchar(100) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1772882184,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 正在导出表  itv_all.user_role 的数据：~13 rows (大约)
REPLACE INTO `user_role` (`id`, `user_id`, `role_id`, `create_time`, `create_user`) VALUES
	('_Ua-FWqG2VREpBKu', 'aS5dFgH8JjKlZxCv', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('6Xa1my3lOKgPcGWl', 'bV6cCxXzZaAsSdDf', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('DMDrQi9J7iEqGpxd', '9fFBlumdne3OonzX', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('EoRTXDbQWyhAzXee', 'cX8zZaAsSdDfFgGh', 'glyu3E_zhot20Aoc', 1770548050, 'annod'),
	('ew_5W4OlZfJ4JPwD', 'oP9iUuYyTtRrEeWw', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('jfxiPuHWTPhbBxFt', 'cV2bNnMmLlKkJjHh', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('mM2_bV4o7az5GFbd', 'xZ9aAsSdDfFgGhHj', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('rIxiwyWslXqAss74', 'mB5vCcxXzZaAsSdD', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('RJus4JBQ1A3utesq', 'fM0aKpL9QwErTyUi', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('U0OB1OfoqgZ-zNiL', '69aPXEG5d6IH3_2m', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
	('uE8mq_HlIMaZKdPi', 'bN2cXmZ7AsDfGhJk', 'glyu3E_zhot20Aoc', 1770549023, 'annod'),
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
