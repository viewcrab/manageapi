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
  `billing_time` int(10) unsigned NOT NULL DEFAULT 1770556135,
  `billing_desc` varchar(500) DEFAULT NULL,
  `enabled` varchar(255) NOT NULL DEFAULT 'Y',
  `update_time` int(10) unsigned NOT NULL DEFAULT 1770556135,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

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

-- 导出  表 itv_all.family 结构
CREATE TABLE IF NOT EXISTS `family` (
  `id` varchar(255) NOT NULL,
  `family_name` varchar(100) NOT NULL,
  `ownerId` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `desc` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1770556134,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1770556134,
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
  `applied_time` int(10) unsigned NOT NULL DEFAULT 1770556134,
  `approved_time` int(10) unsigned DEFAULT NULL,
  `rejected_time` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_6ebf3587c2490a15a8a522ab493` (`familyId`),
  KEY `FK_3562f33f65550c291c984f6f116` (`userId`),
  CONSTRAINT `FK_3562f33f65550c291c984f6f116` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_6ebf3587c2490a15a8a522ab493` FOREIGN KEY (`familyId`) REFERENCES `family` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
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
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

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
  `create_time` int(10) unsigned DEFAULT 1770556135,
  `sort` int(10) unsigned NOT NULL DEFAULT 1,
  `update_time` int(10) unsigned DEFAULT NULL,
  `create_user` varchar(100) DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  `extend` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`extend`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.role 结构
CREATE TABLE IF NOT EXISTS `role` (
  `id` varchar(255) NOT NULL,
  `role_name` varchar(100) NOT NULL,
  `system` varchar(50) NOT NULL,
  `role_type` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1770556135,
  `create_user` varchar(100) DEFAULT NULL,
  `update_time` int(10) unsigned DEFAULT NULL,
  `update_user` varchar(100) DEFAULT NULL,
  `enabled` varchar(1) NOT NULL DEFAULT 'Y',
  PRIMARY KEY (`id`),
  KEY `FK_2ed7bba61ca83a39c63c236a49a` (`create_user`),
  CONSTRAINT `FK_2ed7bba61ca83a39c63c236a49a` FOREIGN KEY (`create_user`) REFERENCES `user` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

-- 导出  表 itv_all.role_resource 结构
CREATE TABLE IF NOT EXISTS `role_resource` (
  `id` varchar(255) NOT NULL,
  `role_id` varchar(16) NOT NULL,
  `resource_ids` text NOT NULL,
  `element_ids` text NOT NULL,
  `create_time` int(10) unsigned NOT NULL DEFAULT 1770556135,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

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
  `create_time` int(10) unsigned NOT NULL DEFAULT 1770556134,
  `update_time` int(10) unsigned NOT NULL DEFAULT 1770556134,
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
  `create_time` int(10) unsigned NOT NULL DEFAULT 1770556135,
  `create_user` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- 数据导出被取消选择。

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
