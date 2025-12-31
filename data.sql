-- --------------------------------------------------------
-- 主机:                           127.0.0.1
-- 服务器版本:                        10.6.5-MariaDB - mariadb.org binary distribution
-- 服务器操作系统:                      Win64
-- HeidiSQL 版本:                  12.1.0.6537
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
CREATE DATABASE IF NOT EXISTS `itv_all` /*!40100 DEFAULT CHARACTER SET utf8mb4 */;
USE `itv_all`;

-- 导出  表 itv_all.category 结构
CREATE TABLE IF NOT EXISTS `category` (
  `id` int(11) NOT NULL AUTO_INCREMENT COMMENT 'id',
  `pid` int(11) DEFAULT NULL COMMENT '父id',
  `label` varchar(100) NOT NULL COMMENT '分类名',
  `value` varchar(100) NOT NULL COMMENT '分类值',
  `icon` varchar(50) DEFAULT NULL COMMENT '图标路径',
  `desc` varchar(255) DEFAULT NULL COMMENT '描述',
  `create_time` int(10) unsigned NOT NULL DEFAULT 0 COMMENT '创建时间',
  `update_time` int(10) unsigned NOT NULL DEFAULT 0 COMMENT '更新时间',
  `path` varchar(255) DEFAULT NULL COMMENT '路径',
  `sort` int(10) unsigned zerofill DEFAULT NULL COMMENT '排序',
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_4f0f3ecd39f846b48c0f7596f0` (`value`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4;

-- 正在导出表  itv_all.category 的数据：~4 rows (大约)
INSERT IGNORE INTO `category` (`id`, `pid`, `label`, `value`, `icon`, `desc`, `create_time`, `update_time`, `path`) VALUES
	(1, NULL, '集团', 'company', NULL, NULL, 0, 0, NULL),
	(2, 1, '广东子公司', 'gdcompany', NULL, NULL, 0, 0, NULL),
	(3, 1, '北京子公司', 'bjcompany', NULL, NULL, 0, 0, NULL),
	(4, NULL, '大连集团', 'companydy', NULL, NULL, 0, 0, NULL);

-- 导出  表 itv_all.user 结构
CREATE TABLE IF NOT EXISTS `user` (
  `user_code` char(50) NOT NULL,
  `mobile` char(16) NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 0,
  `update_time` int(10) unsigned NOT NULL,
  `pwd` varchar(255) NOT NULL,
  `enabled` varchar(255) NOT NULL,
  `id` varchar(36) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_fe0500a8745daeb0ea476dc731` (`user_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 正在导出表  itv_all.user 的数据：~4 rows (大约)
INSERT IGNORE INTO `user` (`user_code`, `mobile`, `create_time`, `update_time`, `pwd`, `enabled`, `id`) VALUES
	('admin', '15018499455', 1766711791, 1766712354, '123456789', 'Y', ''),
	('admin3', '15018499450', 0, 0, 'amdin', 'Y', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b'),
	('admin2', '150184994552', 0, 0, 'amdin', 'Y', 'ab254513-d6cb-4613-bcee-bc79ef016b6a'),
	('admin4', '15018499451', 0, 0, 'amdin', 'Y', 'be3327c7-fc6d-4d15-b988-8d81bda5f2ec');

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 正在导出表  itv_all.user_info 的数据：~3 rows (大约)
INSERT IGNORE INTO `user_info` (`user_code`, `id`, `user_phone`, `avatar`, `user_id`) VALUES
	('admin2', 'e04ed31f-113c-4d5f-97b2-aad0eff4f246', '150184994552', '', 'ab254513-d6cb-4613-bcee-bc79ef016b6a'),
	('admin3', 'e9daaaf4-776a-4e81-a4c8-60862a9c7b46', '15018499450', '', '8fe60bbf-c2ad-4e34-a3bd-7a1aefb31f4b'),
	('admin4', 'ed67373d-d033-4bd3-8619-97befd6d1578', '15018499451', '', 'be3327c7-fc6d-4d15-b988-8d81bda5f2ec');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
