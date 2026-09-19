-- ============================================================
-- 账单分类迁移：quick_code BILLING_TYPE → billing_category
-- 数据库: itv_all
--
-- 目的：把账单的「分类」从快码字典（billing.billingType 存快码 value）
--       迁到独立分类表（billing.billing_category_id 存分类 id）。
--
-- 前提：
--   1. billing_category 表与 billing.billing_category_id 列已存在
--      （应用启动时 BillingRepository.ensureTables() 已建；
--        或先跑 sql/billing-category-tables.sql）
--   2. billingType 列保留不删（过渡与回滚兜底）
--
-- 执行：node scripts/run-sql.cjs sql/billing-category-migrate.sql
--
-- 幂等：可重复执行。
--   - 分类 id 由 MD5(名称) 派生，是名称的纯函数 → 重跑必得同一主键
--   - 回填只填 billing_category_id IS NULL 的行，不覆盖人工修正
--   - 已存在的分类行一整行都不动（含 name），后台改过的名字不会被重跑打回
--     —— 靠 ON DUPLICATE KEY UPDATE 写成空操作实现，见步骤 1 的 ⚠️
-- ============================================================

-- ------------------------------------------------------------
-- 0. 表/列存在性兜底
-- ------------------------------------------------------------
SET @tbl := (SELECT COUNT(*) FROM information_schema.tables
             WHERE table_schema = DATABASE() AND table_name = 'billing_category');
SET @msg := IF(@tbl = 0,
  'billing_category 表不存在！请先执行 sql/billing-category-tables.sql 或启动一次应用',
  'billing_category 表已就绪');
SELECT @msg AS `step0_前置检查`;

SET @col := (SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = 'billing'
               AND column_name = 'billing_category_id');
SET @ddl := IF(@col = 0,
  'ALTER TABLE `billing` ADD COLUMN `billing_category_id` VARCHAR(16) NULL DEFAULT NULL COMMENT ''账单分类 billing_category.id（新）'' AFTER `billingType`',
  'SELECT ''billing.billing_category_id 已存在，跳过'' AS note');
PREPARE s FROM @ddl; EXECUTE s; DEALLOCATE PREPARE s;

-- ------------------------------------------------------------
-- 1. 每个 BILLING_TYPE 快码 → 一条公共分类（user_id = NULL）
--
--    ⚠️ 关键：billing.billingType 存的是快码的 value，而展示名一直是快码的 label。
--       所以新分类的 name 取 qc.label，不是 qc.value。
--       弄反了会静默建出叫 FOOD 而不是「餐饮」的分类。
--
--    同名 label（两个快码 label 相同）靠唯一键 + ON DUPLICATE KEY UPDATE 收敛成一行，
--    两个快码的账单最终落到同一分类 —— 这正是「同一归属下名称唯一」的预期行为。
--
--    ⚠️ ON DUPLICATE KEY UPDATE 必须是**空操作**（`id` = `id`），不能写成 name = VALUES(name)。
--       写 name 的话，这个「INSERT 用的是快码 label」的赋值会在重跑时**覆盖已存在的行**：
--       管理员在后台把公共分类「面包」改名成「面包干」之后，任何人重跑一次本脚本，
--       名字就被打回「面包」—— 而本文件头部承诺的是「可重复执行」。已实测复现过。
--       空操作只是为了吃掉唯一键冲突（避免报 ER_DUP_ENTRY），不承担同步语义：
--       这个脚本的职责是「把缺的补上」，不是「把快的对齐」。
-- ------------------------------------------------------------
INSERT INTO `billing_category`
  (`id`, `user_id`, `parent_id`, `name`, `path`, `icon`, `sort`, `enabled`, `create_time`, `update_time`)
SELECT CONCAT('bc', SUBSTR(MD5(LEFT(qc.label, 100)), 1, 14)),
       NULL,
       NULL,
       LEFT(qc.label, 100),
       CONCAT('/', CONCAT('bc', SUBSTR(MD5(LEFT(qc.label, 100)), 1, 14))),
       NULL,
       qc.id,
       'Y',
       UNIX_TIMESTAMP(),
       UNIX_TIMESTAMP()
FROM `quick_code` qc
WHERE qc.group_code = 'BILLING_TYPE'
  AND qc.label IS NOT NULL
  AND qc.label <> ''
ON DUPLICATE KEY UPDATE
  `id` = `id`;   -- 空操作，见上方 ⚠️：只吃冲突，不改任何列

-- ------------------------------------------------------------
-- 2. 兜底：库里存在、但快码里已被删掉的 billingType 值也各建一条公共分类。
--    否则这些历史账单迁移后「分类」列会变空。
--    注意：因此迁移后分类数可能多于快码数，看最后的验证查询。
-- ------------------------------------------------------------
INSERT INTO `billing_category`
  (`id`, `user_id`, `parent_id`, `name`, `path`, `icon`, `sort`, `enabled`, `create_time`, `update_time`)
SELECT CONCAT('bc', SUBSTR(MD5(LEFT(b.billingType, 100)), 1, 14)),
       NULL,
       NULL,
       LEFT(b.billingType, 100),
       CONCAT('/', CONCAT('bc', SUBSTR(MD5(LEFT(b.billingType, 100)), 1, 14))),
       NULL,
       0,
       'Y',
       UNIX_TIMESTAMP(),
       UNIX_TIMESTAMP()
FROM (SELECT DISTINCT `billingType` FROM `billing`
      WHERE `billingType` IS NOT NULL AND `billingType` <> '') b
LEFT JOIN `quick_code` qc
       ON qc.group_code = 'BILLING_TYPE' AND qc.value = b.billingType
WHERE qc.id IS NULL
ON DUPLICATE KEY UPDATE `id` = `id`;   -- 空操作，同上

-- ------------------------------------------------------------
-- 3. 回填 billing.billing_category_id
--    只填 NULL 的行 —— 重跑不会覆盖人工修正过的分类
-- ------------------------------------------------------------
UPDATE `billing` b
JOIN `quick_code` qc
  ON qc.group_code = 'BILLING_TYPE' AND qc.value = b.billingType
JOIN `billing_category` c
  ON c.user_id IS NULL AND c.name = LEFT(qc.label, 100)
SET b.billing_category_id = c.id
WHERE b.billing_category_id IS NULL;

-- 3b. 步骤 2 那些兜底分类的回填
UPDATE `billing` b
JOIN `billing_category` c
  ON c.user_id IS NULL AND c.name = LEFT(b.billingType, 100)
SET b.billing_category_id = c.id
WHERE b.billing_category_id IS NULL
  AND b.billingType IS NOT NULL
  AND b.billingType <> '';

-- ------------------------------------------------------------
-- 4. 验证
-- ------------------------------------------------------------
-- 4.1 公共分类数（应 ≥ BILLING_TYPE 快码数）
SELECT COUNT(*) AS `公共分类数`
FROM `billing_category` WHERE `user_id` IS NULL;

-- 4.2 未迁移账单数（应尽量为 0；剩余的都是 billingType 为空的账单）
SELECT COUNT(*) AS `未迁移账单数`
FROM `billing` WHERE `billing_category_id` IS NULL;

-- 4.3 分类分布
SELECT c.`name` AS `分类`, COUNT(*) AS `账单数`
FROM `billing` b
JOIN `billing_category` c ON c.id = b.billing_category_id
GROUP BY c.id, c.`name`
ORDER BY `账单数` DESC;

-- 4.4 兜底分类（快码里已不存在、由步骤 2 建出来的）—— 人工确认这些名字是否合理
SELECT c.`id`, c.`name`
FROM `billing_category` c
LEFT JOIN `quick_code` qc
       ON qc.group_code = 'BILLING_TYPE' AND qc.label = c.`name`
WHERE c.`user_id` IS NULL AND qc.id IS NULL;
