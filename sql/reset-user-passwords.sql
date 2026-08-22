-- ============================================================
-- 用户密码统一重置脚本（MD5 加盐存储）
-- 新规则：user.pwd = md5(CONCAT('viewcrabuser', 明文密码))
-- 本脚本将所有用户的密码重置为 admin123
--   密文 = md5('viewcrabuseradmin123') = e184f3b95aec8e38c61206328fe36290
-- 兼容 MariaDB / MySQL（MD5() 函数内置）
-- 用法：mysql -uroot -proot itv_all < sql/reset-user-passwords.sql
-- ============================================================

USE `itv_all`;

UPDATE `user`
SET `pwd`        = MD5(CONCAT('viewcrabuser', 'admin123')),
    `update_time` = UNIX_TIMESTAMP();

-- 校验：应返回与上面一致的密文 e184f3b95aec8e38c61206328fe36290
SELECT `user_code`, `pwd` FROM `user` LIMIT 5;
