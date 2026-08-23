-- ============================================================
-- 博客管理菜单注册脚本
-- 数据库: itv_all
-- 说明:
--   1. 新增顶级 MENU「博客管理」+ 两个 PAGE 子页（文章管理 /blog/article、评论管理 /blog/comment）
--   2. 仅追加到 主席(ADMIN) 角色 oprsZkzJ7GSx_Dpk（博客后台仅管理员可见）
-- 前端路由 /blog/article /blog/comment 由 pages/admin/blog/*.subpage.tsx 自动生成
-- 权限缓存 15 分钟，改动后调用 GET /api/user/permissions/refresh 或等待过期
-- ============================================================

-- 1. 新增顶级菜单「博客管理」
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'blogMenu0801',                -- 资源ID
  NULL,                          -- 顶级菜单
  '博客管理',                     -- 显示名称
  'blog:manage',                 -- 资源编码
  NULL,                          -- 顶级菜单无路由
  'MENU',                        -- 资源类型：菜单
  'PC',                          -- 适用终端：PC
  'system',                      -- 所属系统
  'icon-book',                   -- 图标
  UNIX_TIMESTAMP(),              -- 创建时间(秒)
  90,                            -- 排序（置于菜单末尾）
  UNIX_TIMESTAMP(),              -- 更新时间(秒)
  'admin',                       -- 创建人
  'admin',                       -- 更新人
  'Y',                           -- 启用
  NULL                           -- 扩展属性
)
ON DUPLICATE KEY UPDATE
  `resource_name` = VALUES(`resource_name`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- 2. 新增子页「文章管理」
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'blogArtPage0801',             -- 资源ID
  'blogMenu0801',                -- 父菜单：博客管理
  '文章管理',                     -- 显示名称
  'blog:article',                -- 资源编码
  '/blog/article',               -- 路由路径
  'PAGE',                        -- 资源类型：页面
  'PC',                          -- 适用终端：PC
  'system',                      -- 所属系统
  'icon-file-text',              -- 图标
  UNIX_TIMESTAMP(),              -- 创建时间(秒)
  1,                             -- 排序
  UNIX_TIMESTAMP(),              -- 更新时间(秒)
  'admin',                       -- 创建人
  'admin',                       -- 更新人
  'Y',                           -- 启用
  NULL                           -- 扩展属性
)
ON DUPLICATE KEY UPDATE
  `resource_name` = VALUES(`resource_name`),
  `resource_path` = VALUES(`resource_path`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- 3. 新增子页「评论管理」
INSERT INTO `resource` (
  `id`, `pid`, `resource_name`, `resource_code`, `resource_path`,
  `type`, `resource_type`, `system`, `icon`,
  `create_time`, `sort`, `update_time`, `create_user`, `update_user`, `enabled`, `extend`
) VALUES (
  'blogCmtPage0801',             -- 资源ID
  'blogMenu0801',                -- 父菜单：博客管理
  '评论管理',                     -- 显示名称
  'blog:comment',                -- 资源编码
  '/blog/comment',               -- 路由路径
  'PAGE',                        -- 资源类型：页面
  'PC',                          -- 适用终端：PC
  'system',                      -- 所属系统
  'icon-comment',                -- 图标
  UNIX_TIMESTAMP(),              -- 创建时间(秒)
  2,                             -- 排序
  UNIX_TIMESTAMP(),              -- 更新时间(秒)
  'admin',                       -- 创建人
  'admin',                       -- 更新人
  'Y',                           -- 启用
  NULL                           -- 扩展属性
)
ON DUPLICATE KEY UPDATE
  `resource_name` = VALUES(`resource_name`),
  `resource_path` = VALUES(`resource_path`),
  `icon` = VALUES(`icon`),
  `enabled` = 'Y';

-- 4. 将三个资源追加到 主席(ADMIN) 角色的 resource_ids
UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('blogMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'blogMenu0801'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'
  AND (LOCATE('blogMenu0801', `resource_ids`) = 0 OR `resource_ids` IS NULL);

UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('blogArtPage0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'blogArtPage0801'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'
  AND (LOCATE('blogArtPage0801', `resource_ids`) = 0 OR `resource_ids` IS NULL);

UPDATE `role_resource`
SET `resource_ids` = CONCAT(
  `resource_ids`,
  IF(LOCATE('blogCmtPage0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`, 1) = '' OR `resource_ids` IS NULL, '', ','),
  'blogCmtPage0801'
)
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk'
  AND (LOCATE('blogCmtPage0801', `resource_ids`) = 0 OR `resource_ids` IS NULL);

-- 5. 验证
SELECT id, pid, resource_name, resource_path, type, icon, sort, enabled
FROM `resource`
WHERE id IN ('blogMenu0801', 'blogArtPage0801', 'blogCmtPage0801');

SELECT r.role_name, rr.resource_ids
FROM `role_resource` rr
JOIN `role` r ON r.id = rr.role_id
WHERE rr.role_id = 'oprsZkzJ7GSx_Dpk';
