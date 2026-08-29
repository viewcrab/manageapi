-- ============================================================
-- 员工模块快码数据（quick_code）
-- 说明：quick_code.value 有 UNIQUE 约束，重复执行会冲突；按需清空对应 group 后重跑。
--       POSITION / POSITION_LEVEL 快码仅在本地不存在时使用，线上如已有同名 value 请先核对。
-- ============================================================

-- 岗位快码 POSITION
INSERT INTO `quick_code` (`pid`, `group_code`, `label`, `value`, `create_time`, `update_time`)
VALUES (NULL, 'POSITION', '前端开发', 'FRONTEND', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '后端开发', 'BACKEND', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '产品经理', 'PM', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', 'UI设计', 'UI', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '测试工程师', 'QA', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '运维工程师', 'OPS', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '项目经理', 'PJM', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '人力资源', 'HR', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION', '财务', 'FINANCE', UNIX_TIMESTAMP(), UNIX_TIMESTAMP());

-- 职级快码 POSITION_LEVEL（P1-P10）
INSERT INTO `quick_code` (`pid`, `group_code`, `label`, `value`, `create_time`, `update_time`)
VALUES (NULL, 'POSITION_LEVEL', 'P1', 'P1', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P2', 'P2', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P3', 'P3', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P4', 'P4', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P5', 'P5', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P6', 'P6', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P7', 'P7', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P8', 'P8', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P9', 'P9', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'POSITION_LEVEL', 'P10', 'P10', UNIX_TIMESTAMP(), UNIX_TIMESTAMP());

-- 员工状态快码 EMPLOYEE_STATUS
INSERT INTO `quick_code` (`pid`, `group_code`, `label`, `value`, `create_time`, `update_time`)
VALUES (NULL, 'EMPLOYEE_STATUS', '试用期', 'probation', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'EMPLOYEE_STATUS', '在职', 'active', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'EMPLOYEE_STATUS', '离职', 'resigned', UNIX_TIMESTAMP(), UNIX_TIMESTAMP());

-- 附件分类快码 ATTACHMENT_CATEGORY
INSERT INTO `quick_code` (`pid`, `group_code`, `label`, `value`, `create_time`, `update_time`)
VALUES (NULL, 'ATTACHMENT_CATEGORY', '身份证', 'id_card', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '学历证书', 'education', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '劳动合同', 'contract', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '证件照', 'photo', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '简历', 'resume', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '社保卡', 'social_security', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '银行卡', 'bank_card', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '体检报告', 'health_report', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '录用通知书', 'offer', UNIX_TIMESTAMP(), UNIX_TIMESTAMP()),
       (NULL, 'ATTACHMENT_CATEGORY', '其他', 'others', UNIX_TIMESTAMP(), UNIX_TIMESTAMP());
