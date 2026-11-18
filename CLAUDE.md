# NestJS 项目架构文档

## 📋 项目概述

这是一个基于 **NestJS** 的企业级全栈应用，采用模块化架构，集成了以下核心功能：

- 🔐 **JWT 认证与权限管理**（RBAC）
- 💬 **实时聊天系统**（WebSocket + 群聊/单聊）
- 📁 **文件管理**（上传/临时存储/永久存储/流式访问）
- 🤖 **AI 对话代理**（对接 DeepSeek API）
- 👨‍👩‍👧 **家庭管理**（家庭创建/成员邀请/审核）
- 💰 **账单管理**（收支记录/分类统计）
- 🔄 **快码系统**（数据字典/缓存）
- 📱 **扫码登录**（PC + App 双端）

------

## 🏗️ 架构分层

text

```
src/
├── main.ts                    # 应用入口（全局配置、Swagger、CORS）
├── app.module.ts              # 根模块（导入所有子模块）
├── controller/                # 基础控制器（示例）
├── service/                   # 基础服务（示例）
├── common/                    # 公共模块
│   ├── decorators/            # 装饰器（Public、RateLimit、ToNumber）
│   ├── guards/                # 守卫（JwtAuthGuard、AiRateLimitGuard、JwtStrategy）
│   ├── interceptors/          # 拦截器（RateLimitHeaderInterceptor）
│   └── vo/                    # 视图对象（PaginatedVo）
├── config/                    # 配置（RSA 密钥）
├── entities/                  # 全局实体（User、Category、FileTemp）
├── filter/                    # 全局过滤器（异常处理、响应包装）
├── modules/                   # 业务模块（核心）
│   ├── ai/                    # AI 代理模块
│   ├── app/                   # 应用管理模块
│   ├── auth/                  # 认证授权模块
│   ├── billing/               # 账单模块
│   ├── category/              # 分类模块
│   ├── family/                # 家庭模块
│   ├── file/                  # 文件管理模块
│   ├── quickCode/             # 快码模块
│   ├── redis/                 # Redis 模块
│   ├── resource/              # 资源管理模块
│   ├── user/                  # 用户模块
│   └── websocket/             # WebSocket 聊天模块
├── types/                     # TypeScript 类型定义
└── utils/                     # 工具函数（RSA、精确计算、日志）
```



------

## 📦 核心模块详解

### 1. 🔐 认证与权限模块 (`auth/`)

| 文件                               | 功能                             |
| :--------------------------------- | :------------------------------- |
| `auth.module.ts`                   | 模块定义，导入 TypeORM、Redis    |
| `role.controller.ts`               | 角色 CRUD、分配权限、管理用户    |
| `role.service.ts`                  | 角色业务逻辑 + 权限缓存清除      |
| `permission-cache.service.ts`      | Redis 缓存用户权限（15分钟 TTL） |
| `entities/role.entity.ts`          | 角色实体                         |
| `entities/role-resource.entity.ts` | 角色-资源关联                    |
| `entities/user-role.entity.ts`     | 用户-角色关联                    |
| `dto/auth.dto.ts`                  | 角色 DTO                         |
| `vo/auth.vo.ts`                    | 角色响应 VO                      |

**权限模型：**

text

```
用户 → 角色 → 资源（菜单/页面/按钮）
```



- 支持 **ADMIN**（全权限）和 **NORMAL** 两种角色类型
- 资源分：`MENU`（菜单）、`PAGE`（页面）、`ELEMENT`（按钮）
- 权限缓存：Redis 15 分钟，变更时自动清除

------

### 2. 👤 用户模块 (`user/`)

| 文件                  | 功能                           |
| :-------------------- | :----------------------------- |
| `user.controller.ts`  | 用户 CRUD、登录/注册、扫码登录 |
| `user.service.ts`     | 用户业务逻辑、JWT 签发         |
| `qr-login.service.ts` | 扫码登录会话管理（Redis）      |
| `user.dto.ts`         | 登录/注册/查询 DTO             |

**登录方式：**

1. **账号密码登录**（RSA 加密传输）
2. **扫码登录**（PC 生成二维码 → App 扫码 → 确认）
3. **Token 刷新**（refresh token 有效期 360 天）

**用户状态：** `enabled: 'Y' | 'N'`

------

### 3. 📁 文件管理模块 (`file/`)

| 文件                                   | 功能                    |
| :------------------------------------- | :---------------------- |
| `file.controller.ts`                   | 上传/确认/访问/删除     |
| `file.service.ts`                      | 文件存储逻辑 + 定时清理 |
| `entities/file-record.entity.ts`       | 永久文件记录            |
| `entities/file-access-token.entity.ts` | 临时访问令牌            |
| `src/entities/file-temp.entity.ts`     | 临时文件记录            |

**存储流程：**

text

```
上传 → 临时区（2h 过期）→ 确认 → 永久区 → 生成访问地址
```



**访问方式：**

- **临时地址**：`/api/file/temp-stream/:tokenId`（2h 有效期）
- **永久地址**：`/api/file/perm-stream/:id`（无时限）
- **批量生成**：支持一次生成多个文件的访问地址

**归属（user_id）：** 上传接口取 `@CurrentUserId()` 写入 `file_temp.user_id`，
confirm 转永久时带到 `file_record.user_id`；`GET /api/file/my-list` 只返回当前用户
上传的永久文件（`file/list` 仍是全量，管理端用）。历史数据 user_id 为 NULL，不在
「我的文件」中出现。建列脚本：`sql/file-user-id.sql`。

**定时清理：** 每小时清理过期临时文件和访问令牌

------

### 4. 💬 WebSocket 聊天模块 (`websocket/`)

| 文件                          | 功能                             |
| :---------------------------- | :------------------------------- |
| `websocket.gateway.ts`        | WebSocket 网关（连接/消息/信令） |
| `websocket.module.ts`         | 模块定义，启动时建表             |
| `services/message.service.ts` | 消息存储/查询/已读               |
| `services/group.service.ts`   | 群聊 CRUD/成员管理               |
| `entities/message.entity.ts`  | 消息实体（分片表）               |
| `utils/chat-session.util.ts`  | 分片表路由（64 张表）            |
| `chat.controller.ts`          | REST 接口（会话列表/群管理）     |

**消息分片策略：**

- 64 张分片表：`chat_messages_0` ~ `chat_messages_63`
- **单聊**：按 `userId1 + userId2` 哈希路由
- **群聊**：按 `groupId` 哈希路由

**支持功能：**

- ✅ 单聊/群聊实时消息
- ✅ 历史消息分页查询
- ✅ 未读消息统计
- ✅ 多端登录（PC + App 同时在线）
- ✅ WebRTC 信令转发（视频/语音通话）

------

### 5. 🤖 AI 代理模块 (`ai/`)

| 文件               | 功能                     |
| :----------------- | :----------------------- |
| `ai.controller.ts` | 流式对话接口             |
| `ai.service.ts`    | 转发请求到 Python AI API |
| `ai.dto.ts`        | 消息 DTO（含校验）       |
| `ai.module.ts`     | 模块定义                 |

**流程：**

text

```
前端 → NestJS（JWT 鉴权 + 限流）→ Python AI API（DeepSeek）
```



**限流：** 默认每用户每分钟 10 次请求（可配置 `AI_RATE_LIMIT_MAX_REQUESTS`）

------

### 6. 🏠 家庭模块 (`family/`)

| 文件                               | 功能                |
| :--------------------------------- | :------------------ |
| `family.controller.ts`             | 创建/邀请/申请/审核 |
| `family.service.ts`                | 家庭业务逻辑        |
| `entities/family.entity.ts`        | 家庭实体            |
| `entities/family.member.entity.ts` | 家庭成员实体        |

**成员状态：**

- `PENDING(0)`：待审核
- `APPROVED(1)`：已加入
- `REJECTED(2)`：已拒绝
- `INVITE(4)`：邀请中
- `DISABLED(5)`：黑名单

**N+1 优化：** 批量查询家庭成员数量，避免循环查询

------

### 7. 💰 账单模块 (`billing/`)

| 文件                    | 功能                     |
| :---------------------- | :----------------------- |
| `billing.controller.ts` | 创建/更新/删除/查询/汇总 |
| `billing.service.ts`    | 账单业务逻辑             |
| `billing.entity.ts`     | 账单实体                 |

**字段：** `value`（金额）、`platform`（平台）、`billingType`（分类）、`type`（收支）

**汇总：** 按 `platform` 或 `billingType` 分组统计

------

### 8. 📊 快码模块 (`quickCode/`)

| 文件                         | 功能                     |
| :--------------------------- | :----------------------- |
| `quickCode.controller.ts`    | 快码组/快码 CRUD         |
| `quickCode.service.ts`       | 快码业务逻辑             |
| `quickCode.cache.service.ts` | Redis 缓存（1 小时 TTL） |
| `quickCode.entity.ts`        | 快码组/快码实体          |

**用途：** 数据字典（平台类型、账单分类、应用类型等）

------

### 9. 🗂️ 资源管理模块 (`resource/`)

| 文件                            | 功能                       |
| :------------------------------ | :------------------------- |
| `resource.controller.ts`        | 资源 CRUD + 树形查询       |
| `resource.service.ts`           | 资源业务逻辑               |
| `resource-module.controller.ts` | 资源模块 CRUD              |
| `entities/resource.entity.ts`   | 资源实体（菜单/页面/按钮） |

**资源类型：**

- `MENU`：侧边栏菜单
- `PAGE`：页面入口
- `ELEMENT`：按钮/操作

------

### 10. 📱 应用管理模块 (`app/`)

| 文件                             | 功能           |
| :------------------------------- | :------------- |
| `app.controller.ts`              | 应用/版本 CRUD |
| `app.service.ts`                 | 应用业务逻辑   |
| `entities/app.entity.ts`         | 应用实体       |
| `entities/app-version.entity.ts` | 应用版本实体   |

------

## 🔧 公共组件

### Guards（守卫）

| 文件                     | 功能                                 |
| :----------------------- | :----------------------------------- |
| `jwt-auth.guard.ts`      | JWT 认证（支持 `@Public()` 跳过）    |
| `jwt.strategy.ts`        | JWT 策略（支持 Header/Cookie/Query） |
| `ai-rate-limit.guard.ts` | AI 接口限流（Redis 计数）            |

### Interceptors（拦截器）

| 文件                               | 功能                                   |
| :--------------------------------- | :------------------------------------- |
| `wrapResponseInterceptor.ts`       | 统一响应格式 `{ data, code, message }` |
| `rate-limit-header.interceptor.ts` | 添加限流响应头                         |

### Decorators（装饰器）

| 文件                      | 功能                      |
| :------------------------ | :------------------------ |
| `public.decorator.ts`     | `@Public()` 跳过 JWT 认证 |
| `rate-limit.decorator.ts` | `@RateLimit()` 自定义限流 |

### Filters（过滤器）

| 文件                       | 功能                       |
| :------------------------- | :------------------------- |
| `http.exception.filter.ts` | 统一异常处理（含日志分级） |

------

## 🗄️ 数据库设计要点

### 分片表策略

- **聊天消息**：64 张分片表（`chat_messages_0` ~ `63`）
- **路由算法**：哈希取模

### 主键策略

- **UUID**：使用 `nanoid(16)` 生成
- **自增 ID**：部分表使用 `PrimaryGeneratedColumn`

### 时间字段

- 统一使用 **秒级时间戳**（`getTimeInt()`）
- `createTime`、`updateTime`、`billingTime`

------

## 🚀 启动方式

bash

```
# 开发模式
pnpm start:dev

# 生产模式
pnpm build
pnpm start:prod

# 测试
pnpm test
pnpm test:e2e
```



------

## 📚 API 文档

启动后访问：`http://localhost:3000/api-docs`（Swagger UI）

------

## 🔑 环境变量（`.env`）

| 变量         | 说明        |
| :----------- | :---------- |
| `DB_HOST`    | 数据库地址  |
| `JWT_SECRET` | JWT 密钥    |
| `REDIS_HOST` | Redis 地址  |
| `AI_API_URL` | AI API 地址 |
| `LOG_LEVEL`  | 日志级别    |

------

## 🧪 测试文件分布

| 文件                               | 测试对象       |
| :--------------------------------- | :------------- |
| `ai-rate-limit.guard.spec.ts`      | AI 限流守卫    |
| `permission-cache.service.spec.ts` | 权限缓存服务   |
| `billing.service.spec.ts`          | 账单服务       |
| `family.service.spec.ts`           | 家庭服务       |
| `user.service.spec.ts`             | 用户服务       |
| `logger.spec.ts`                   | 日志工具       |
| `preciseMath.spec.ts`              | 精确计算工具   |
| `app.e2e-spec.ts`                  | 端到端测试     |
| `auth.e2e-spec.ts`                 | 认证端到端测试 |

本回答由 AI 生成，内容仅供参考，请仔细甄别