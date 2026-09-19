-- ============================================================
-- 账单分类（billing_category）建表脚本
-- 数据库: itv_all
-- 说明:
--   1. 新建 billing_category 表（系统公共分类 + 用户私有分类，最多两级树形）
--   2. 为 billing 表补 billing_category_id 列与索引
--
-- 本文件是 BillingRepository.ensureTables() 的手工备份版：
-- 应用启动时会自动执行同样的幂等 DDL，正常情况下无需手工跑。
-- 只有在你需要「不启 Nest 先把表建好」时才执行：
--   node scripts/run-sql.cjs sql/billing-category-tables.sql
--
-- ⚠️ owner_key 是生成列，唯一键 (owner_key, name) 靠它实现。
--    MySQL 唯一索引把多个 NULL 视为互不相同，若直接用 (user_id, name)，
--    公共分类（user_id IS NULL）会无限重复插入。
--    表达式里的 enabled 判断同样靠这个特性：分类是软删的，软删行取 NULL 让出名字，
--    否则删掉「夜宵」之后就再也建不出「夜宵」。
-- ============================================================

-- 1. 账单分类表
CREATE TABLE IF NOT EXISTS `billing_category` (
  `id`          VARCHAR(16)  NOT NULL                     COMMENT 'nanoid(16)',
  `user_id`     VARCHAR(255) NULL                         COMMENT '归属 user.id；NULL = 系统公共分类',
  `parent_id`   VARCHAR(16)  NULL                         COMMENT '父分类 id；NULL = 顶级',
  `name`        VARCHAR(100) NOT NULL                     COMMENT '分类名称（同一归属下唯一）',
  `path`        VARCHAR(255) NOT NULL DEFAULT ''          COMMENT '祖先链 /id/id，子树前缀查询用',
  `icon`        VARCHAR(50)  NULL                         COMMENT '图标（emoji 或类名）',
  `sort`        INT          NOT NULL DEFAULT 0           COMMENT '排序，越小越靠前',
  `enabled`     CHAR(1)      NOT NULL DEFAULT 'Y'         COMMENT 'Y=正常 N=软删除',
  `owner_key`   VARCHAR(255) GENERATED ALWAYS AS (
                  IF(`enabled` = 'Y', IFNULL(`user_id`,'__SYSTEM__'), NULL)
                ) STORED
                                                          COMMENT '仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字',
  `create_time` INT UNSIGNED NOT NULL DEFAULT 0,
  `update_time` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_billing_category_owner_name` (`owner_key`,`name`),
  KEY `idx_billing_category_user`   (`user_id`),
  KEY `idx_billing_category_parent` (`parent_id`),
  KEY `idx_billing_category_path`   (`path`),
  KEY `idx_billing_category_name`   (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COMMENT='账单分类（系统公共 + 用户私有，树形）';

-- ⚠️ 刻意不写 COLLATE：本库默认 utf8mb4_uca1400_ai_ci（MariaDB 12），
--    billing / quick_code 都是这个。分类表要 JOIN 它们，排序规则不一致会报
--    ER_CANT_AGGREGATE_2COLLATIONS: Illegal mix of collations。
-- 兜住早期用 utf8mb4_general_ci 建过表的库：
SET @tblCollation := (SELECT table_collation FROM information_schema.tables
                      WHERE table_schema = DATABASE() AND table_name = 'billing_category');
SET @dbCollation := @@collation_database;
SET @ddl := IF(@tblCollation IS NOT NULL AND @tblCollation <> @dbCollation,
  CONCAT('ALTER TABLE `billing_category` CONVERT TO CHARACTER SET utf8mb4 COLLATE ', @dbCollation),
  'SELECT ''billing_category 排序规则已对齐，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- 1b. owner_key 表达式补 enabled 判断（兜住早期建的库）
--     旧表达式只有 IFNULL(user_id,...)，软删行依然占着 (owner_key,name) 唯一键，
--     用户删掉一个分类后就再也建不出同名分类。
SET @expr := (SELECT generation_expression FROM information_schema.columns
              WHERE table_schema = DATABASE() AND table_name = 'billing_category'
                AND column_name = 'owner_key');
SET @ddl := IF(@expr IS NOT NULL AND @expr NOT LIKE '%enabled%',
  'ALTER TABLE `billing_category` MODIFY COLUMN `owner_key` VARCHAR(255) GENERATED ALWAYS AS (IF(`enabled` = ''Y'', IFNULL(`user_id`,''__SYSTEM__''), NULL)) STORED COMMENT ''仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字''',
  'SELECT ''billing_category.owner_key 已含 enabled 判断或列不存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- 1c. 唯一键（若 1b 之前表已存在但没建唯一键）
SET @uq := (SELECT COUNT(*) FROM information_schema.statistics
            WHERE table_schema = DATABASE() AND table_name = 'billing_category'
              AND index_name = 'uq_billing_category_owner_name');
SET @ddl := IF(@uq = 0,
  'ALTER TABLE `billing_category` ADD UNIQUE KEY `uq_billing_category_owner_name` (`owner_key`,`name`)',
  'SELECT ''uq_billing_category_owner_name 已存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. billing 补列（MySQL 无 ADD COLUMN IF NOT EXISTS，用 information_schema 守卫）
SET @col := (SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = 'billing'
               AND column_name = 'billing_category_id');
SET @ddl := IF(@col = 0,
  'ALTER TABLE `billing` ADD COLUMN `billing_category_id` VARCHAR(16) NULL DEFAULT NULL COMMENT ''账单分类 billing_category.id（新）'' AFTER `billingType`',
  'SELECT ''billing.billing_category_id 已存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

SET @idx := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'billing'
               AND index_name = 'idx_billing_category_id');
SET @ddl := IF(@idx = 0,
  'ALTER TABLE `billing` ADD KEY `idx_billing_category_id` (`billing_category_id`)',
  'SELECT ''idx_billing_category_id 已存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- 3. billing 补 user_id 索引（原表没有，而所有列表/汇总都按 user_id 过滤）
SET @idx := (SELECT COUNT(*) FROM information_schema.statistics
             WHERE table_schema = DATABASE() AND table_name = 'billing'
               AND index_name = 'idx_billing_user');
SET @ddl := IF(@idx = 0,
  'ALTER TABLE `billing` ADD KEY `idx_billing_user` (`user_id`)',
  'SELECT ''idx_billing_user 已存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- 4. 验证
SHOW CREATE TABLE `billing_category`;
SHOW COLUMNS FROM `billing` LIKE 'billing_category_id';
SHOW INDEX FROM `billing` WHERE Key_name IN ('idx_billing_category_id','idx_billing_user');
