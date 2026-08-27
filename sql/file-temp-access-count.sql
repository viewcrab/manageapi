-- ============================================================
-- 文件管理：file_temp 增加访问次数列
-- 数据库: itv_all
-- 说明: 临时文件（含临时图片）被实际访问一次 access_count +1
-- 执行: mysql -uroot -proot itv_all < sql/file-temp-access-count.sql
-- ============================================================

ALTER TABLE `file_temp`
  ADD COLUMN `access_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '访问次数（每次被实际访问+1）' AFTER `size`;

-- 验证
SHOW COLUMNS FROM `file_temp` LIKE 'access_count';
