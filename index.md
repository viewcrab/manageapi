# NestJS API 项目文档

## 项目概述

这是一个基于 NestJS 框架的 TypeScript 后端项目，使用了现代化的 Node.js 开发技术栈，具有良好的架构设计和扩展性。

## 项目结构

```
.
├── src/
│   ├── app.module.ts              # 根模块
│   ├── main.ts                    # 应用入口
│   ├── controller/                # 控制器目录
│   ├── service/                   # 服务目录
│   ├── entities/                  # 数据实体
│   ├── modules/                   # 业务模块
│   ├── filter/                    # 过滤器
│   ├── common/                    # 公共模块
│   ├── config/                    # 配置文件
│   ├── types/                     # 类型定义
│   └── utils/                     # 工具函数
├── package.json                   # 项目依赖和脚本
├── README.md                      # 项目说明
└── .env                           # 环境变量配置
```

## 技术栈

- **框架**: NestJS 11.0.1
- **语言**: TypeScript
- **数据库**: MySQL
- **ORM**: TypeORM 0.3.28
- **认证**: JWT + Passport
- **缓存**: Redis (cache-manager)
- **API 文档**: Swagger
- **验证**: class-validator
- **构建工具**: pnpm

## 核心模块

### 1. 认证模块 (AuthModule)
- 用户权限管理
- 角色资源管理
- 权限缓存服务

### 2. 用户模块 (UserModule)
- 用户管理功能
- JWT 认证策略
- 用户服务

### 3. 其他模块
- Category (分类模块)
- Family (家庭模块)
- Billing (账单模块)
- Resource (资源模块)
- Question (问题模块)
- QuickCode (快捷码模块)
- WebSocket (WebSocket 模块)

## 核心功能

### 认证机制
- 使用 JWT 进行用户认证
- 支持基于角色的访问控制 (RBAC)
- 用户登录/注册功能

### 数据库配置
- 使用 TypeORM 连接 MySQL 数据库
- 自动建表功能（仅开发环境）
- 数据库连接配置通过环境变量管理

### API 文档
- 集成 Swagger UI
- 提供完整的 API 接口文档
- 支持 JWT 认证

### 缓存机制
- 使用 Redis 缓存
- 全局缓存配置
- 支持缓存过期时间设置

### 全局配置
- 全局异常过滤器
- 全局响应包装拦截器
- 跨域支持

## 项目启动

### 安装依赖
```bash
pnpm install
```

### 开发模式运行
```bash
pnpm run start:dev
```

### 生产模式运行
```bash
pnpm run start:prod
```

### 运行测试
```bash
# 单元测试
pnpm run test
    
# 端到端测试
pnpm run test:e2e

# 代码覆盖率
pnpm run test:cov
```

## 环境配置

项目使用 `.env` 文件进行环境配置，主要配置项包括：
- `DB_HOST`: 数据库主机地址
- `DB_PORT`: 数据库端口
- `DB_USERNAME`: 数据库用户名
- `DB_PASSWORD`: 数据库密码
- `DB_DATABASE`: 数据库名称
- `JWT_SECRET`: JWT 密钥
- `JWT_EXPIRES_IN`: JWT 过期时间

## API 文档访问

启动项目后，可以通过以下地址访问 API 文档：
```
http://localhost:3000/api-docs
```

## 项目特点

1. **模块化设计**: 采用 NestJS 的模块化架构，便于维护和扩展
2. **类型安全**: 使用 TypeScript 提供完整的类型检查
3. **认证授权**: 完整的 JWT 认证和 RBAC 权限控制
4. **数据库集成**: 使用 TypeORM 进行数据库操作
5. **缓存支持**: 集成 Redis 缓存机制
6. **API 文档**: 自动生成 Swagger 文档
7. **测试友好**: 完善的测试配置和测试用例
8. **开发体验**: 支持热更新和开发模式

## 项目扩展

该项目可以轻松扩展，添加新的业务模块，例如：
- 添加新的实体和模块
- 扩展认证和权限系统
- 集成更多第三方服务
- 添加 WebSocket 功能
- 实现更复杂的业务逻辑


pm2 start dist/main.js   --name "api"   --env production   --instances 1   --exec-mode fork
