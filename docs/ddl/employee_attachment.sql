-- ============================================================
-- 员工附件表 employee_attachment
-- 说明：user_id / file_id 引用其他表主键（VARCHAR(255)），统一 VARCHAR(255) 保证类型一致
-- ============================================================
CREATE TABLE IF NOT EXISTS `employee_attachment` (
  `id`                 VARCHAR(32)   NOT NULL COMMENT '附件ID（nanoid）',
  `user_id`            VARCHAR(255)  NOT NULL COMMENT '关联 employee.user_id',
  `category`           VARCHAR(50)   NOT NULL COMMENT '分类：id_card/education/contract/photo/resume/social_security/bank_card/health_report/offer/others',
  `category_label`     VARCHAR(50)   NULL COMMENT '分类显示名',
  `file_id`            VARCHAR(255)  NOT NULL COMMENT '关联 file_record.id',
  `file_name`          VARCHAR(255)  NOT NULL COMMENT '原始文件名',
  `file_size`          INT UNSIGNED  NOT NULL COMMENT '文件大小(字节)',
  `mime_type`          VARCHAR(100)  NULL COMMENT 'MIME类型',
  `description`        VARCHAR(500)  NULL COMMENT '备注',
  `is_required`        TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '是否必填',
  `sort_order`         INT           NOT NULL DEFAULT 0 COMMENT '排序',
  `gmt_create`         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `gmt_modified`       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '修改时间',
  `creator`            VARCHAR(255)  NULL COMMENT '创建人ID',
  `modifier`           VARCHAR(255)  NULL COMMENT '修改人ID',
  `is_deleted`         TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '逻辑删除：0-未删除 1-已删除',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_category` (`category`),
  KEY `idx_is_deleted` (`is_deleted`),
  CONSTRAINT `fk_employee_attachment_user` FOREIGN KEY (`user_id`) REFERENCES `employee` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='员工附件表';
