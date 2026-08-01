-- 应用类型快码种子数据（幂等，可重复执行）
-- 配合应用管理模块：应用类型 appType 引用 APP_TYPE 组的 value

-- 1. 快码组：应用类型（已存在则跳过）
INSERT INTO quick_code_group (group_label, group_value, icon, `desc`, create_time, update_time)
SELECT '应用类型', 'APP_TYPE', NULL, '应用类型：app/h5/小程序', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()
WHERE NOT EXISTS (
  SELECT 1 FROM quick_code_group WHERE group_value = 'APP_TYPE'
);

-- 2. 三个根快码：app / h5 / mini_program（已存在则跳过）
--    group_code 存 groupValue（'APP_TYPE'），pid=NULL，path='/value'
INSERT INTO quick_code (pid, group_code, label, value, path, icon, `desc`, create_time, update_time)
SELECT * FROM (
  SELECT NULL AS pid, 'APP_TYPE' AS group_code, 'APP' AS label, 'app' AS value, '/app' AS path, NULL AS icon, '原生App' AS `desc`, UNIX_TIMESTAMP() AS create_time, UNIX_TIMESTAMP() AS update_time
  UNION ALL
  SELECT NULL, 'APP_TYPE', 'H5', 'h5', '/h5', NULL, 'H5应用', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()
  UNION ALL
  SELECT NULL, 'APP_TYPE', '小程序', 'mini_program', '/mini_program', NULL, '小程序', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()
) AS t
WHERE NOT EXISTS (
  SELECT 1 FROM quick_code WHERE value IN ('app','h5','mini_program')
);
