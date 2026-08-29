-- ============================================================
-- 员工操作日志表 employee_log
-- 说明：user_id / operator_id 引用 user.id（VARCHAR(255)），统一 VARCHAR(255)
-- ============================================================
CREATE TABLE IF NOT EXISTS `employee_log` (
  `id`             VARCHAR(32)   NOT NULL COMMENT '日志ID（nanoid）',
  `user_id`        VARCHAR(255)  NOT NULL COMMENT '员工用户ID',
  `operator_id`    VARCHAR(255)  NOT NULL COMMENT '操作用户ID',
  `action`         VARCHAR(50)   NOT NULL COMMENT '操作类型：create/update/delete/resign/restore/attachment_upload/attachment_delete',
  `action_label`   VARCHAR(50)   NULL COMMENT '操作显示名',
  `before_data`    JSON          NULL COMMENT '修改前数据',
  `after_data`     JSON          NULL COMMENT '修改后数据',
  `remark`         VARCHAR(500)  NULL COMMENT '备注',
  `ip_address`     VARCHAR(50)   NULL COMMENT '操作IP',
  `user_agent`     VARCHAR(255)  NULL COMMENT '设备信息',
  `gmt_create`     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `is_deleted`     TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_operator_id` (`operator_id`),
  KEY `idx_action` (`action`),
  KEY `idx_gmt_create` (`gmt_create`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='员工操作日志表';
