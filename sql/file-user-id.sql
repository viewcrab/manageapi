-- ============================================================
-- 文件管理：file_temp / file_record 增加上传者 user_id 列
-- 数据库: itv_all
-- 说明: 写文章页「从我的文件选择」需要按上传者过滤，只能选自己上传的文件。
--   上传接口取 @CurrentUserId() 写入 file_temp，转永久时带到 file_record。
--   user.id 为 VARCHAR(255)（nanoid16 与 UUID36 混存），引用列必须同宽。
--   历史数据 user_id 为 NULL，不会出现在「我的文件」列表中。
-- 执行: mysql -uroot -proot itv_all < sql/file-user-id.sql
-- ============================================================

ALTER TABLE `file_temp`
  ADD COLUMN `user_id` VARCHAR(255) NULL DEFAULT NULL COMMENT '上传者 user.id（历史数据为空）'
    AFTER `permanent_intent`;

ALTER TABLE `file_record`
  ADD COLUMN `user_id` VARCHAR(255) NULL DEFAULT NULL COMMENT '上传者 user.id（历史数据为空）'
    AFTER `mime_type`;

ALTER TABLE `file_temp` ADD INDEX `idx_file_temp_user_id` (`user_id`);
ALTER TABLE `file_record` ADD INDEX `idx_file_record_user_id` (`user_id`);

-- 验证
SHOW COLUMNS FROM `file_temp` LIKE 'user_id';
SHOW COLUMNS FROM `file_record` LIKE 'user_id';
