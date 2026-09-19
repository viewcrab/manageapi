-- ============================================================
-- 账单分类管理 菜单注册脚本
-- 数据库: itv_all
--
-- 说明:
--   1. 在 resource 表新增「账单分类管理」页面资源（挂在「系统管理」菜单下）
--   2. 新增 4 个 ELEMENT 权限码资源
--   3. 将 PAGE 追加到 主席 与 省长 角色的 resource_ids
--   4. 将权限码授予 省长 角色（role_api_permission）
--
-- ⚠️ 本库里 主席(oprsZkzJ7GSx_Dpk) 与 省长(glyu3E_zhot20Aoc) 的 role_type **都是 'ADMIN'**。
--    ADMIN 角色由 PermissionCacheService 直接下发全部 resource 和全部 ELEMENT 码，
--    所以步骤 3 里 PAGE 的 resource_ids 追加、步骤 4 的 4 条 role_api_permission，
--    在当前数据下都是**空操作**（做了也不出错，但证明不了任何事）。
--    要真正验证「非 ADMIN 角色能看到这个页面和按钮」，必须把 PAGE 挂到一个
--    role_type='NORMAL' 的角色上；本库现有角色里没有这样的目标，故未验证。
--    步骤 4 保留的意义：将来若有 NORMAL 角色要开这个页面，那 4 条授予是必需的。
--
-- ⚠️ 前端路由 /billing-category 由 pages/admin/billing-category/billing-category.subpage.tsx
--    自动生成（文件名 → 路由，目录层级无关）。resource_path 必须与路由字符串完全一致，
--    否则权限守卫 fail-closed 会直接 403 且侧边栏不出现入口。
--
-- ⚠️ resource.pid 是 VARCHAR(16)，资源 id 必须 ≤16 字符 —— 故用 billingCatPage01（正好 16）。
--
-- ⚠️ ELEMENT 的 id 按 PermissionSyncService 的派生规则手写：
--    'perm_' + code.replace(/[^a-zA-Z0-9_]/g, '_')
--    这样启动时的权限码自动同步会因「resource_code 已存在」而跳过，不重复建。
--    但「跳过」不等于「挂对了」—— 见下面步骤 2b 的强制改挂。
--
-- 执行：node scripts/run-sql.cjs sql/billing-category-menu.sql
-- ============================================================

-- ------------------------------------------------------------
-- 1. PAGE：账单分类管理 /billing-category（挂在「系统管理」Hm9uvjSnAwsJCp4y 下）
-- ------------------------------------------------------------
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'billingCatPage01',
  'Hm9uvjSnAwsJCp4y',
  '账单分类管理',
  'billing:category',
  '/billing-category',
  'PAGE',
  'PC',
  'system',
  'icon-appstore',
  UNIX_TIMESTAMP(),
  8,
  UNIX_TIMESTAMP(),
  'admin',
  'admin',
  'Y',
  NULL
)
ON DUPLICATE KEY UPDATE
  `pid` = VALUES(`pid`),
  `resource_name` = VALUES(`resource_name`),
  `resource_path` = VALUES(`resource_path`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- ------------------------------------------------------------
-- 2. ELEMENT：4 个权限码（挂在新页面下）
-- ------------------------------------------------------------
INSERT IGNORE INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`
) VALUES
  ('perm_billing_category_manage', 'billingCatPage01', '账单分类管理', 'billing:category:manage', NULL,
   'ELEMENT', 'PC', 'system', NULL, UNIX_TIMESTAMP(), 1, UNIX_TIMESTAMP(), 'admin', 'admin', 'Y'),
  ('perm_billing_category_create', 'billingCatPage01', '新增账单分类', 'billing:category:create', NULL,
   'ELEMENT', 'PC', 'system', NULL, UNIX_TIMESTAMP(), 2, UNIX_TIMESTAMP(), 'admin', 'admin', 'Y'),
  ('perm_billing_category_update', 'billingCatPage01', '编辑账单分类', 'billing:category:update', NULL,
   'ELEMENT', 'PC', 'system', NULL, UNIX_TIMESTAMP(), 3, UNIX_TIMESTAMP(), 'admin', 'admin', 'Y'),
  ('perm_billing_category_delete', 'billingCatPage01', '删除账单分类', 'billing:category:delete', NULL,
   'ELEMENT', 'PC', 'system', NULL, UNIX_TIMESTAMP(), 4, UNIX_TIMESTAMP(), 'admin', 'admin', 'Y');

-- ------------------------------------------------------------
-- 2b. 强制把 4 个 ELEMENT 改挂到新页面下
--
--     为什么不能只靠上面的 INSERT IGNORE：
--     PermissionSyncService 在启动时会按 PARENT_LOCATORS 里的 'billing:' → '/billing'
--     自动创建 billing:* 开头的权限码。本库里帐单页的 resource_path 是历史值 '/admin/billing'
--     （旧命名 admin.billing.subpage.tsx 的产物；现行约定由文件名点号转斜杠，实际路由是 /billing），
--     定位失败后走兜底挂到了「系统管理」。
--     于是 perm_billing_category_manage 会先于本脚本存在，INSERT IGNORE 直接跳过、不改挂载点，
--     结果取决于「应用是否先启动过」—— 这里显式纠正，让脚本与执行顺序无关。
--
--     注意 ELEMENT.pid 只影响「角色授权/资源管理」页里的展示归属与祖先补全，
--     权限码解析走 (id, type='ELEMENT')，所以这纯粹是归属正确性问题。
-- ------------------------------------------------------------
UPDATE `resource`
SET `pid` = 'billingCatPage01',
    -- 同步服务建的 manage 行 sort 是默认 2000，归一成与 INSERT 一致，权限列表排序才稳定
    `sort` = CASE `resource_code`
               WHEN 'billing:category:manage' THEN 1
               WHEN 'billing:category:create' THEN 2
               WHEN 'billing:category:update' THEN 3
               WHEN 'billing:category:delete' THEN 4
               ELSE `sort`
             END,
    `update_time` = UNIX_TIMESTAMP()
WHERE `resource_code` IN (
    'billing:category:manage',
    'billing:category:create',
    'billing:category:update',
    'billing:category:delete'
  )
  AND `type` = 'ELEMENT'
  AND (`pid` IS NULL OR `pid` <> 'billingCatPage01' OR `sort` >= 2000);

-- ------------------------------------------------------------
-- 3. PAGE 授权给角色（fail-closed：不在 resource_ids 里 = 403 + 侧边栏无入口）
-- ------------------------------------------------------------
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('billingCatPage01', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'billingCatPage01'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'      -- 主席（role_type='ADMIN'，本步实为空操作）
  AND (LOCATE('billingCatPage01', `resource_ids`) = 0 OR `resource_ids` IS NULL);

UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('billingCatPage01', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'billingCatPage01'
)
WHERE `role_id` = 'glyu3E_zhot20Aoc'     -- 省长（role_type='ADMIN'，本步实为空操作）
  AND (LOCATE('billingCatPage01', `resource_ids`) = 0 OR `resource_ids` IS NULL);

-- ------------------------------------------------------------
-- 4. 接口权限码授予 省长 角色
--    非 ADMIN 角色必须走 role_api_permission，否则前端 <Permission code="..."> 与
--    ListTable 的 operation 过滤会把按钮全部隐藏。
--    但见文件头的警告：省长当前 role_type='ADMIN'，这几条现在不生效 —— 保留是为了
--    将来把本页面挂到真正的 NORMAL 角色上时不必回头补。
-- ------------------------------------------------------------
INSERT IGNORE INTO `role_api_permission` (`role_id`, `permission_code`, `create_time`, `create_user`) VALUES
  ('glyu3E_zhot20Aoc', 'billing:category:manage', UNIX_TIMESTAMP(), 'admin'),
  ('glyu3E_zhot20Aoc', 'billing:category:create', UNIX_TIMESTAMP(), 'admin'),
  ('glyu3E_zhot20Aoc', 'billing:category:update', UNIX_TIMESTAMP(), 'admin'),
  ('glyu3E_zhot20Aoc', 'billing:category:delete', UNIX_TIMESTAMP(), 'admin');

-- ------------------------------------------------------------
-- 5. 验证
-- ------------------------------------------------------------
SELECT id, pid, resource_name, resource_code, resource_path, type, sort, enabled
FROM `resource`
WHERE id = 'billingCatPage01' OR pid = 'billingCatPage01';

SELECT r.role_name, rr.resource_ids
FROM `role_resource` rr
JOIN `role` r ON r.id = rr.role_id
WHERE rr.role_id IN ('oprsZkzJ7GSx_Dpk', 'glyu3E_zhot20Aoc');

SELECT role_id, permission_code FROM `role_api_permission`
WHERE permission_code LIKE 'billing:category:%';
