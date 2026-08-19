-- ============================================================
-- 组织架构菜单注册脚本
-- 数据库: itv_all
-- 说明:
--   1. 在 resource 表新增"组织架构"页面资源（挂在"系统管理"菜单下）
--   2. 将新资源分配给 主席(ADMIN) 和 省长(NORMAL) 两个角色
--   前端路由 /architecture 由 pages/admin/base/architecture/architecture.subpage.tsx 自动生成
-- 执行: mysql -uroot -proot itv_all < sql/architecture-menu.sql
-- ============================================================

-- 1. 新增"组织架构"菜单资源（PAGE 类型，挂在"系统管理" Hm9uvjSnAwsJCp4y 下）
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'archMenu0801',                  -- 资源ID（16位）
  'Hm9uvjSnAwsJCp4y',              -- 父ID：系统管理
  '组织架构',                       -- 显示名称
  'architecture:manage',           -- 资源编码
  '/architecture',                 -- 路由路径（前端自动生成）
  'PAGE',                          -- 资源类型：页面
  'PC',                            -- 适用终端：PC
  'system',                        -- 所属系统
  'icon-team',                     -- 图标（menu.utils.ts 图标映射表已含: TeamOutlined）
  UNIX_TIMESTAMP(),                -- 创建时间(秒)
  7,                               -- 排序（系统管理下: 1菜单 2角色 3快码 4用户 5家庭 6文件 7架构）
  UNIX_TIMESTAMP(),                -- 更新时间(秒)
  'admin',                         -- 创建人
  'admin',                         -- 更新人
  'Y',                             -- 启用
  NULL                             -- 扩展属性
)
ON DUPLICATE KEY UPDATE
  `resource_name` = VALUES(`resource_name`),
  `resource_path` = VALUES(`resource_path`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- 2. 将组织架构资源分配给 主席(ADMIN) 角色
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('archMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '', '', ','),
  'archMenu0801'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'      -- 主席(ADMIN)
  AND LOCATE('archMenu0801', `resource_ids`) = 0;

-- 3. 将组织架构资源分配给 省长(NORMAL) 角色
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('archMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '', '', ','),
  'archMenu0801'
)
WHERE `role_id` = 'glyu3E_zhot20Aoc'     -- 省长(NORMAL，全业务权限)
  AND LOCATE('archMenu0801', `resource_ids`) = 0;

-- 4. 验证（执行后查询确认）
SELECT id, pid, resource_name, resource_path, type, icon, sort, enabled
FROM `resource` WHERE id = 'archMenu0801';

SELECT r.role_name, rr.resource_ids
FROM `role_resource` rr
JOIN `role` r ON r.id = rr.role_id
WHERE rr.role_id IN ('oprsZkzJ7GSx_Dpk', 'glyu3E_zhot20Aoc');
