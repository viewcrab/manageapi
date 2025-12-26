import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('user') // 指定数据库表名为 'user'
export class User {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'user_code', type: 'char', length: 50, unique: true })
  userCode: string; // TypeScript 属性名（驼峰），映射到数据库字段 user_id

  @Column({ type: 'char', length: 16 })
  mobile: string;

  @Column({ name: 'pwd', select: false }) // 查询时不返回密码
  pwd: string;

  @Column({ name: 'create_time', type: 'int', unsigned: true, default: 0 })
  createTime: number;

  @Column({ name: 'update_time', type: 'int', unsigned: true, default: 0 })
  updateTime: number;
}

/**
 * CREATE TABLE `user` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `user_code` CHAR(50) NOT NULL COMMENT '用户帐号',
    `mobile` CHAR(16) NOT NULL COMMENT '登录手机号',
    `pwd` CHAR(64) NOT NULL COMMENT '密码加密',
    
    -- 新增：创建时间（Unix 时间戳，秒）
    `create_time` INT UNSIGNED NOT NULL DEFAULT (UNIX_TIMESTAMP()) COMMENT '创建时间（时间戳）',
    
    -- 新增：更新时间（Unix 时间戳，秒），自动更新
    `update_time` INT UNSIGNED NOT NULL DEFAULT (UNIX_TIMESTAMP()) ON UPDATE (UNIX_TIMESTAMP()) COMMENT '更新时间（时间戳）',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_userCode` (`user_code`)  -- 注意：字段名是 user_code，不是 userCode
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';
 */