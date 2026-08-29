-- ============================================================
-- 员工表 employee
-- 阿里规范：gmt_create / gmt_modified 审计字段、is_deleted 逻辑删除、version 乐观锁
-- 说明：user_id / supervisor_id / architecture_id 引用其他表主键（均 VARCHAR(255)），
--       为保证 JOIN / 外键类型一致，统一使用 VARCHAR(255)（见 memory：引用 user.id 的列必须 ≥ VARCHAR(255)）
-- ============================================================
CREATE TABLE IF NOT EXISTS `employee` (
  `user_id`                VARCHAR(255)  NOT NULL COMMENT '用户ID（主键，关联 user.id）',
  `employee_no`            VARCHAR(32)   NOT NULL COMMENT '工号',
  `entry_date`             DATE          NOT NULL COMMENT '入职日期',
  `resign_date`            DATE          NULL COMMENT '离职日期',
  `position_code`          VARCHAR(50)   NULL COMMENT '岗位编码（POSITION 快码）',
  `position_level_code`    VARCHAR(50)   NULL COMMENT '职级编码（POSITION_LEVEL 快码）',
  `status`                 VARCHAR(20)   NOT NULL DEFAULT 'probation' COMMENT '状态：probation/active/resigned',
  `architecture_id`        VARCHAR(255)  NULL COMMENT '架构节点ID（关联 architecture.id）',
  `supervisor_id`          VARCHAR(255)  NULL COMMENT '直属上级（指向 employee.user_id）',
  `work_phone`             VARCHAR(20)   NULL COMMENT '工作电话',
  `work_email`             VARCHAR(100)  NULL COMMENT '工作邮箱',
  `bank_card_no`           VARCHAR(255)  NULL COMMENT '银行卡号（AES-256-GCM 加密）',
  `bank_name`              VARCHAR(100)  NULL COMMENT '开户银行',
  `bank_branch`            VARCHAR(200)  NULL COMMENT '开户支行',
  `bank_account_name`      VARCHAR(100)  NULL COMMENT '开户姓名',
  `bank_province`          VARCHAR(50)   NULL COMMENT '开户省份',
  `bank_city`              VARCHAR(50)   NULL COMMENT '开户城市',
  `bank_swift_code`        VARCHAR(20)   NULL COMMENT 'SWIFT代码',
  `emergency_contact`      VARCHAR(100)  NULL COMMENT '紧急联系人',
  `emergency_phone`        VARCHAR(20)   NULL COMMENT '紧急联系电话',
  `emergency_relation`     VARCHAR(50)   NULL COMMENT '紧急联系人关系',
  `gmt_create`             DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `gmt_modified`           DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  `creator`                VARCHAR(255)  NULL COMMENT '创建人ID',
  `modifier`               VARCHAR(255)  NULL COMMENT '修改人ID',
  `is_deleted`             TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  `version`                INT           NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
  `ext`                    JSON          NULL COMMENT '扩展字段',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_employee_no` (`employee_no`),
  KEY `idx_architecture_id` (`architecture_id`),
  KEY `idx_supervisor_id` (`supervisor_id`),
  KEY `idx_status` (`status`),
  KEY `idx_entry_date` (`entry_date`),
  KEY `idx_gmt_modified` (`gmt_modified`),
  KEY `idx_is_deleted` (`is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='员工表';
