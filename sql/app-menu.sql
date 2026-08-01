-- ============================================================
-- 应用管理菜单注册脚本
-- 数据库: itv_all
-- 说明:
--   1. 在 resource 表新增"应用管理"页面资源（挂在"系统管理"菜单下）
--   2. 将新资源追加到 主席(ADMIN) 和 省长(NORMAL) 角色的 resource_ids（逗号分隔字符串）
--   前端路由 /app 由 pages/admin/app/app.subpage.tsx 自动生成
-- ============================================================

-- 1. 新增"应用管理"菜单资源（PAGE 类型，挂在"系统管理" Hm9uvjSnAwsJCp4y 下）
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'appMgmtMenu0801',                    -- 资源ID
  'Hm9uvjSnAwsJCp4y',                   -- 父ID：系统管理
  '应用管理',                            -- 显示名称
  'app:manage',                         -- 资源编码
  '/app',                               -- 路由路径（前端自动生成）
  'PAGE',                               -- 资源类型：页面
  'PC',                                 -- 适用终端：PC
  'system',                             -- 所属系统
  'icon-app',                           -- 图标
  UNIX_TIMESTAMP(),                     -- 创建时间(秒)
  7,                                    -- 排序（系统管理下: ...6文件 7应用）
  UNIX_TIMESTAMP(),                     -- 更新时间(秒)
  'admin',                              -- 创建人
  'admin',                              -- 更新人
  'Y',                                  -- 启用
  NULL                                  -- 扩展属性
)
ON DUPLICATE KEY UPDATE
  `resource_name` = VALUES(`resource_name`),
  `resource_path` = VALUES(`resource_path`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- 2. 将应用管理资源追加到 主席(ADMIN) 角色的 resource_ids
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('appMgmtMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'appMgmtMenu0801'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'      -- 主席(ADMIN)
  AND (LOCATE('appMgmtMenu0801', `resource_ids`) = 0 OR `resource_ids` IS NULL);

-- 3. 将应用管理资源追加到 省长(NORMAL) 角色的 resource_ids
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('appMgmtMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'appMgmtMenu0801'
)
WHERE `role_id` = 'glyu3E_zhot20Aoc'     -- 省长(NORMAL)
  AND (LOCATE('appMgmtMenu0801', `resource_ids`) = 0 OR `resource_ids` IS NULL);

-- 4. 验证
SELECT id, pid, resource_name, resource_path, type, icon, sort, enabled
FROM `resource` WHERE id = 'appMgmtMenu0801';

SELECT r.role_name, rr.resource_ids
FROM `role_resource` rr
JOIN `role` r ON r.id = rr.role_id
WHERE rr.role_id IN ('oprsZkzJ7GSx_Dpk', 'glyu3E_zhot20Aoc');
