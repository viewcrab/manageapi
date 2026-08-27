-- ============================================================
-- 文件管理：file_access_token 增加地址类型列
-- 数据库: itv_all
-- 说明: 储存区文件可生成 4 种 token 型地址，未登记的地址无法访问
--   perm-anon 免登录永久 / perm-auth 登录永久(?token=)
--   temp-auth 1小时登录   / temp-anon 1小时免登
--   NULL = 旧版 2 小时免登临时地址（历史数据，仍由 /temp-stream 服务）
-- 执行: mysql -uroot -proot itv_all < sql/file-address-type.sql
-- ============================================================

ALTER TABLE `file_access_token`
  ADD COLUMN `type` CHAR(12) NULL DEFAULT NULL COMMENT '地址类型: perm-anon/perm-auth/temp-auth/temp-anon; NULL=旧2h临时地址' AFTER `file_id`;

-- 验证
SHOW COLUMNS FROM `file_access_token` LIKE 'type';
