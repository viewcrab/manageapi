# NestJS 企业级全栈后端 API

一个基于 **NestJS 11 + TypeScript + MySQL + Redis** 的模块化后端服务，作为多个前端应用的统一 API 网关与业务后端：

- **Flutter App**（移动端业务）
- **React 管理后台**（vite-react-admin）
- **聊天窗口**（chat-window，Socket.IO 实时通信）
- **博客站点**（vite-blog）

后端统一负责身份认证、RBAC 权限、文件存储、消息通信、审批流、组织人事、账单记账、博客内容与 AI 能力代理。

---

## 目录

- [核心能力](#核心能力)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [业务模块说明](#业务模块说明)
- [公共基础设施](#公共基础设施)
- [接口约定](#接口约定)
- [权限模型](#权限模型)
- [文件存储与访问](#文件存储与访问)
- [实时通信](#实时通信)
- [数据库设计](#数据库设计)
- [环境变量](#环境变量)
- [本地启动](#本地启动)
- [构建与部署](#构建与部署)
- [测试](#测试)
- [SQL 脚本](#sql-脚本)
- [开发约定](#开发约定)

---

## 核心能力

| 能力 | 说明 |
| :--- | :--- |
| 🔐 认证与权限 | JWT 登录 / 刷新、扫码登录、RBAC 角色权限、接口权限码、Redis 权限缓存 |
| 👤 用户体系 | 注册、账号密码登录（RSA 加密传输）、PC 扫码登录、在线用户、个人资料 |
| 🗂️ 菜单资源 | 菜单 / 页面 / 按钮三级资源树，角色授权，前端动态菜单 |
| 📁 文件管理 | 临时区 → 永久区两阶段存储、四种访问地址、流式读取、定时清理 |
| 💬 实时聊天 | 单聊 / 群聊、64 张消息分片表、未读数、多端在线、WebRTC 信令 |
| 🤖 AI 代理 | 流式对话转发至 Python aiapi（DeepSeek），带用户鉴权与限流 |
| 💰 账单记账 | 收支记录、分类统计、平台汇总、图片 / 语音 AI 识别记账 |
| 🏠 家庭管理 | 家庭创建、成员邀请 / 申请 / 审核 / 黑名单 |
| 📝 博客 | 文章、专题、评论、点赞、收藏、热度推荐、后台管理 |
| 👨‍💼 员工管理 | 员工档案、入职 / 离职 / 复职、附件、操作日志、银行卡加密存储 |
| 🏢 组织架构 | 部门 / 节点树、成员分配、角色设置、成环检测、我的架构 |
| ✅ 审核流 | 流程模板、节点模板、审批实例、转交、撤回、重新提交、通知推送 |
| 📱 应用管理 | 应用与版本管理、版本发布查询 |
| 📊 运行监控 | Prometheus 文本指标、请求耗时 / 状态码统计 |
| 📚 API 文档 | Swagger UI，带独立登录鉴权保护 |

---

## 技术栈

| 分类 | 选型 |
| :--- | :--- |
| 运行时 / 框架 | Node.js、NestJS 11、TypeScript 5 |
| 数据库 | MySQL 8、TypeORM 0.3（`synchronize: false`） |
| 缓存 | Redis（ioredis） |
| 认证 | JWT（`@nestjs/jwt` + passport-jwt） |
| 实时通信 | Socket.IO（`@nestjs/websockets`） |
| 参数校验 | class-validator / class-transformer |
| API 文档 | Swagger（`@nestjs/swagger`） |
| 文件上传 | Multer |
| 定时任务 | `@nestjs/schedule` |
| 日志 / 部署 | PM2、Docker |

---

## 项目结构

```text
nestjs-api/
├── src/
│   ├── main.ts                     # 应用入口：全局管道/过滤器/拦截器、CORS、静态资源、Swagger
│   ├── app.module.ts               # 根模块：装配所有业务模块与数据库/JWT 配置
│   │
│   ├── common/                     # 公共基础设施（跨模块复用）
│   │   ├── constants/              # 错误码 ErrorCode
│   │   ├── decorators/             # @Public / @CurrentUser / @RequirePermission / @RateLimit / @Log / ToNumber
│   │   ├── filters/                # HttpExceptionFilter：全局异常处理、统一错误响应、日志分级
│   │   ├── guards/                 # JwtAuthGuard、JwtStrategy、PermissionGuard、AdminGuard、AiRateLimitGuard
│   │   ├── interceptors/           # TransformInterceptor（统一响应）、MetricsInterceptor、限流响应头
│   │   ├── metrics/                # 监控模块：GET /api/metrics（Prometheus 文本）
│   │   ├── middleware/             # RequestLogger（requestId + 耗时）、Swagger 文档鉴权
│   │   ├── utils/                  # CacheUtil（Redis 读写穿透）、AppLogger、MetricsService
│   │   └── vo/                     # BaseResponseVo、PaginatedVo
│   │
│   ├── config/                     # 配置（RSA 密钥等）
│   ├── entities/                   # 全局实体：User、Category、FileTemp
│   │
│   ├── modules/                    # 业务模块（核心）
│   │   ├── ai/                     # AI 对话代理（转发 Python aiapi / DeepSeek）
│   │   ├── app/                    # 应用与版本管理
│   │   ├── architecture/           # 组织架构树与成员
│   │   ├── audit/                  # 审核流程引擎、通知、极光推送
│   │   ├── auth/                   # 角色、菜单资源授权、接口权限、权限缓存与同步
│   │   ├── billing/                # 账单、账单分类、AI 记账识别
│   │   ├── blog/                   # 博客文章 / 专题 / 评论 / 点赞 / 收藏
│   │   ├── category/               # 通用分类树
│   │   ├── employee/               # 员工档案、附件、操作日志
│   │   ├── family/                 # 家庭与成员管理
│   │   ├── file/                   # 文件上传、临时/永久存储、访问地址与流式访问
│   │   ├── quickCode/              # 快码（数据字典）与 Redis 缓存
│   │   ├── redis/                  # 全局 Redis 客户端与 CacheUtil
│   │   ├── resource/               # 菜单资源、资源模块
│   │   ├── swagger-auth/           # Swagger 文档登录
│   │   ├── user/                   # 用户、登录、扫码登录、权限查询、在线状态
│   │   └── websocket/              # Socket.IO 聊天网关、消息/群组服务、REST 会话接口
│   │
│   ├── shared/base/                # 预留共享基类目录
│   ├── types/                      # 全局类型声明
│   └── utils/                      # 通用工具：RSA、AES、MD5、精确计算、日志、时间戳
│
├── sql/                            # 建表 / 数据迁移 / 菜单初始化脚本
├── test/                           # E2E 测试
├── uploads/                        # 文件存储根目录（容器中为持久化卷）
├── Dockerfile                      # 生产镜像（pnpm + pm2-runtime）
├── ecosystem.config.js             # PM2 进程配置
└── package.json
```

模块内部统一采用如下分层：

```text
modules/xxx/
├── entities/            # TypeORM 实体
├── dto/                 # 入参 DTO（class-validator 校验）
├── vo/                  # 出参 VO（按需）
├── xxx.controller.ts    # 路由层：参数接收、鉴权注解、Swagger 注解
├── xxx.service.ts       # 业务逻辑层
├── xxx.repository.ts    # 数据访问层（Service 不直接操作 TypeORM）
└── xxx.module.ts        # 模块装配
```

---

## 业务模块说明

### 1. 用户模块 `user/` — `/api/user`

- 账号密码登录（密码经 RSA 加密传输）、注册、Token 刷新、退出登录
- PC 扫码登录：生成二维码 → App 扫码 → 确认 / 取消，状态存 Redis
- 个人资料维护、用户管理、管理员查询
- 权限查询、菜单树、接口权限码、在线用户、未读消息数
- 用户状态：`enabled = 'Y' | 'N'`

### 2. 认证授权模块 `auth/` — `/api/role`、`/api/api-permission`

- 角色 CRUD、给角色分配菜单资源 / 用户 / 接口权限
- 权限模型：`用户 → 角色 → 资源（MENU / PAGE / ELEMENT）`
- 独立接口权限体系：`角色 ↔ 权限码`（`role_api_permission`）
- 启动时通过 `DiscoveryModule` 扫描所有 `@RequirePermission`，自动补齐权限资源
- 权限缓存：Redis 15 分钟，角色/授权变更时主动清除

### 3. 菜单资源模块 `resource/` — `/api/resource`、`/api/resource-module`

- 资源节点 CRUD、移动、树形查询、菜单树查询
- 资源类型：`MENU` 菜单、`PAGE` 页面、`ELEMENT` 按钮/操作
- 资源模块用于对资源做分组管理

### 4. 快码模块 `quickCode/` — `/api/quickCode`

- 数据字典：快码组 + 快码项（平台类型、账单分类、岗位、职级等）
- 树形查询与 CRUD
- Redis 缓存（默认 1 小时），变更时失效

### 5. 分类模块 `category/` — `/api/category`

- 通用树形分类（`pid` / `path`），用于多业务场景的分类数据

### 6. 文件模块 `file/` — `/api/file`

- 上传先进入临时区（默认 2 小时有效），确认后转入永久区
- 支持生成四种访问地址：免登录永久、登录永久、限时 1 小时免登录、限时 1 小时登录
- 文件流式读取、访问次数统计、我的文件 / 全量文件查询
- 删除、临时文件清理；每小时定时清理过期数据
- 文件归属记录在 `file_temp.user_id` → `file_record.user_id`

详见[文件存储与访问](#文件存储与访问)。

### 7. AI 代理模块 `ai/` — `/api/ai`

- 流式对话接口，NestJS 只做 JWT 鉴权、用户状态校验和限流
- 通过 `X-User-*`、`X-Ai-Internal-Key` 请求头转发给 Python aiapi（DeepSeek）
- 默认每用户每分钟 10 次请求，可配置
- 响应直写 `text/event-stream`，绕过统一 JSON 包装

### 8. 账单模块 `billing/` — `/api/billings`、`/api/billing-categories`

- 收支记录 CRUD、按平台 / 分类 / 时间汇总统计
- 账单分类独立管理（管理端 / 用户端接口分离）
- 金额使用 `decimal(10,2)`，配合 `preciseMath` 做精确计算
- **AI 记账识别**：
  - `POST /api/billings/ai/parse-image`：票据/截图识别 → `{金额, 收支, 时间, 分类, 备注}`
  - `POST /api/billings/ai/parse-voice`：语音识别 → 同样字段
  - 图片/音频仅在内存中处理，不落盘；两个接口均挂 `AiRateLimitGuard`

### 9. 家庭模块 `family/` — `/api/family`

- 家庭创建、解散、查询
- 成员邀请 / 申请 / 审核 / 移除 / 拉黑
- 成员状态：待审核、已加入、已拒绝、邀请中、黑名单
- 批量邀请使用单条 `IN` 查询，避免 N+1

### 10. 博客模块 `blog/` — `/api/blog`、`/api/blog/admin`

- 公开端：文章列表 / 详情、热门推荐、专题、评论、点赞、收藏
- 登录端：我的文章、我的专题、我的收藏、草稿编辑与发布
- 后台端：文章 / 评论审核与删除
- 热度算法：`view + like * 3 + comment * 5`
- 正文存 Markdown 源文本，SSR 渲染防 XSS；计数列在事务内原子递增

### 11. 员工模块 `employee/` — `/api/employee`、`/api/employee/attachment`

- 将已有用户设为员工，自动生成工号
- 员工档案：入职日期、岗位、职级、上级、工作联系方式、紧急联系人
- 离职 / 复职、逻辑删除、乐观锁（`version`）
- 银行卡号使用 AES-256-GCM 加密存储（`EMPLOYEE_BANK_CARD_KEY`）
- 附件管理与操作日志
- 岗位 / 职级名称从快码解析

### 12. 组织架构模块 `architecture/` — `/api/architecture`

- 树形组织架构 CRUD、成环检测
- 成员分配、成员角色设置、移除成员
- 全量架构树 / 我的架构树、成员列表

### 13. 审核模块 `audit/` — `/api/audit`、`/api/audit/notification`

- 流程模板与节点模板管理（开始 / 审核 / 转发 / 结束节点）
- 审批实例：草稿、提交、审批、驳回、撤回、重新提交、废弃、撤销
- 节点策略：`ANY` 任一人通过 / `ALL` 全部通过
- 审批记录、撤回历史、通知中心（列表、已读、未读数）
- 极光推送（配置 `JPUSH_*` 后启用）
- 状态机事务统一下沉到 Repository 层

### 14. 实时聊天模块 `websocket/` — `/api/chat` + Socket.IO

- 单聊 / 群聊实时消息，群组 CRUD 与成员管理
- 历史消息分页、会话列表、未读统计与已读回执
- 多端登录（PC + App 同时在线）
- WebRTC 信令转发（`webrtc` / `webrtc:connect` / `webrtc:response` / `webrtc:end`）
- 消息按哈希路由到 64 张分片表

### 15. 应用管理模块 `app/` — `/api/app`

- 应用 CRUD、应用查询
- 应用版本创建 / 更新 / 删除 / 查询，供客户端检查更新

### 16. Swagger 文档鉴权模块 `swagger-auth/` — `/api-docs/login`

- Swagger UI 默认不公开，需先登录或携带有效 Token
- 登录成功后写入 Cookie，供 `/api-docs` 页面访问

### 17. 监控模块 `common/metrics/` — `/api/metrics`

- 全局拦截器按路由统计状态码、耗时
- 输出 Prometheus 文本格式，可直接接入 Prometheus / Grafana

### 18. Redis 模块 `redis/` — 无 HTTP 路由

- 全局单例 Redis 客户端 `REDIS_CLIENT`
- 提供 `CacheUtil`：`getOrSet`（读穿透回源）、`get` / `set` / `del` / `delPattern`
- 缓存故障自动降级，不影响主业务

---

## 公共基础设施

### 全局守卫（按顺序执行）

| 守卫 | 作用 |
| :--- | :--- |
| `JwtAuthGuard` | JWT 认证；`@Public()` 路由跳过 |
| `PermissionGuard` | 校验 `@RequirePermission('xxx:yyy')`；ADMIN 角色直接放行 |
| `AdminGuard` | 仅允许拥有 `ADMIN` 类型角色的用户访问 |
| `AiRateLimitGuard` | 基于 Redis 的 AI 接口限流，按用户维度计数 |

### 全局拦截器 / 过滤器 / 中间件

| 组件 | 作用 |
| :--- | :--- |
| `TransformInterceptor` | 包装成功响应为统一格式 |
| `MetricsInterceptor` | 记录每个请求的状态码与耗时 |
| `HttpExceptionFilter` | 捕获所有异常，输出统一错误结构并分级记日志 |
| `RequestLoggerMiddleware` | 注入 `requestId`，记录请求开始 / 结束 / 慢请求 |
| `swagger-auth.middleware` | 拦截 `/api-docs`、`/api-docs-json`、`/api-docs-yaml`，校验 Token |

### 常用装饰器

| 装饰器 | 说明 |
| :--- | :--- |
| `@Public()` | 跳过 JWT 认证 |
| `@CurrentUser()` / `@CurrentUserId()` | 从 `req.user` 注入当前用户 |
| `@RequirePermission('code')` | 声明接口所需权限码 |
| `@RateLimit({...})` | 自定义接口限流 |
| `@Log()` | 方法级操作日志 |

### 工具函数 `utils/`

- `rsa.utils.ts` / `config/rsaKey.ts`：RSA 加解密（登录密码传输）
- `aes.ts`：AES-256-GCM 加解密（员工银行卡等敏感字段）
- `md5.ts`：密码摘要
- `preciseMath.ts`：金额精确计算
- `logger.ts` / `common/utils/logger.util.ts`：分级日志、requestId 关联
- `getTimeInt()`：秒级时间戳，全项目统一时间字段格式

---

## 接口约定

### 统一响应格式

成功：

```json
{
  "code": 200,
  "success": true,
  "message": "success",
  "data": {},
  "timestamp": 1730000000
}
```

失败：

```json
{
  "code": 40001,
  "success": false,
  "message": "错误原因",
  "data": null,
  "timestamp": 1730000000,
  "path": "/api/xxx"
}
```

控制器与 Service 只需返回业务数据本身，包装由全局拦截器 / 过滤器完成。
流式接口（AI 对话、文件流、Prometheus 指标）使用 `@Res()` 直写响应，绕过包装。

### 认证方式

支持以下任意一种方式携带 JWT：

- Header：`x-access-token: <token>`（默认，可通过 `TOKEN_NAME` 修改）
- Header：`Authorization: Bearer <token>`
- Query：`?token=<token>`
- Cookie：与 `TOKEN_NAME` 同名

### 参数校验

全局 `ValidationPipe` 开启：

- `whitelist: true`：剥离 DTO 未声明字段
- `forbidNonWhitelisted: true`：出现未声明字段直接报错
- `transform: true` + 隐式类型转换

---

## 权限模型

```text
用户 (user)
  └── 用户-角色 (user_role)
        └── 角色 (role, role_type: ADMIN / NORMAL)
              ├── 角色-资源 (role_resource) ──> 资源 (resource: MENU / PAGE / ELEMENT)
              └── 角色-接口权限 (role_api_permission) ──> 权限码 (如 billing:create)
```

- 菜单权限控制前端能看到哪些菜单 / 页面 / 按钮
- 接口权限码控制后端接口是否可调用，由 `@RequirePermission()` 声明
- 权限码在启动时扫描并自动同步为 `ELEMENT` 资源
- ADMIN 角色不受权限码限制
- 用户权限集合缓存在 Redis（15 分钟），授权变更时清除

---

## 文件存储与访问

### 生命周期

```text
上传 ──> 临时区 file_temp（默认 2 小时）
          │
          ├─ 未确认 ──> 到期由定时任务清理
          │
          └─ confirm ──> 永久区 file_record ──> 生成访问地址
```

- 存储路径：`uploads/`（Docker 中挂载为持久化卷）
- 临时访问地址：`/api/file/temp-stream/:tokenId`
- 永久访问地址：`/api/file/perm-stream/:id`
- 静态资源前缀：`/static/`

### 地址类型（`POST /api/file/address`）

| 类型 | 鉴权 | 有效期 |
| :--- | :--- | :--- |
| `perm-anon` | 免登录 | 永久 |
| `perm-auth` | 需登录 | 永久 |
| `temp-anon` | 免登录 | 1 小时 |
| `temp-auth` | 需登录 | 1 小时 |

访问接口只认已登记的 Token：未生成或类型不匹配返回 404，临时地址过期返回 410，并累加访问次数。

### 定时清理

每小时清理过期临时文件、过期访问令牌与失效记录。

---

## 实时通信

- 传输协议：Socket.IO
- 命名空间 / 鉴权：连接时校验 JWT
- 主要事件：

| 事件 | 说明 |
| :--- | :--- |
| `message` | 发送单聊 / 群聊消息 |
| `getChatHistory` | 拉取历史消息 |
| `markAsRead` | 标记已读 |
| `getUnreadCount` | 获取未读数 |
| `ping` | 心跳 |
| `webrtc` / `webrtc:connect` / `webrtc:response` / `webrtc:end` | WebRTC 音视频信令 |

- REST 辅助接口（`/api/chat`）：最近会话、标记已读、群组 CRUD、群成员管理、群历史、群已读

### 消息分片

- 64 张分片表：`chat_messages_0` ~ `chat_messages_63`
- 单聊：按 `userId1 + userId2` 哈希路由
- 群聊：按 `groupId` 哈希路由
- 服务启动时自动建表（幂等）

---

## 数据库设计

- 数据库：MySQL，字符集 `utf8mb4`
- ORM：TypeORM，`synchronize: false`，表结构通过 `sql/` 脚本或模块启动时的幂等建表维护
- 主键：
  - 业务表多用 `nanoid(16)` 字符串主键
  - 部分表使用自增主键（如 `category`）或 UUID（如 `billing`）
- 时间字段：统一秒级时间戳 `int`（`createTime` / `updateTime` 等）
- 部分新模块采用阿里规范字段：`gmt_create` / `gmt_modified` / `is_deleted` / `version`

### 主要数据表

| 领域 | 表 |
| :--- | :--- |
| 用户 / 权限 | `user`、`role`、`user_role`、`role_resource`、`role_api_permission`、`resource`、`resource_module` |
| 字典 / 分类 | `quick_code_group`、`quick_code`、`category` |
| 文件 | `file_temp`、`file_record`、`file_access_token` |
| 账单 | `billing`、`billing_category` |
| 家庭 | `family`、`family_member` |
| 博客 | `blog_article`、`blog_topic`、`blog_comment`、`blog_like`、`blog_favorite` |
| 员工 / 组织 | `employee`、`employee_attachment`、`employee_log`、`architecture`、`architecture_user` |
| 审核 | `audit_flow`、`audit_node_template`、`audit_instance`、`audit_node_instance`、`audit_node_approver`、`audit_notification`、`audit_withdraw_history` |
| 聊天 | `chat_messages_0~63`、`chat_group`、`chat_group_member` |
| 应用 | `app`、`app_version` |

---

## 环境变量

在项目根目录创建 `.env`（生产环境参考 `.env.production`）。

| 变量 | 必填 | 说明 |
| :--- | :--- | :--- |
| `NODE_ENV` | 否 | `development` / `production` |
| `PORT` | 否 | 服务端口，默认 `3000` |
| `DB_HOST` | 是 | MySQL 地址 |
| `DB_PORT` | 否 | MySQL 端口，默认 `3306` |
| `DB_USERNAME` | 是 | 数据库用户名 |
| `DB_PASSWORD` | 是 | 数据库密码 |
| `DB_DATABASE` | 是 | 数据库名 |
| `JWT_SECRET` | 是 | JWT 密钥（缺失启动即失败） |
| `JWT_EXPIRES_IN` | 否 | Access Token 有效期，默认 `3600s` |
| `JWT_ISSUER` | 否 | JWT 签发者，默认 `my-app` |
| `TOKEN_NAME` | 否 | 自定义 Token Header 名，默认 `x-access-token` |
| `REDIS_HOST` | 是 | Redis 地址 |
| `REDIS_PORT` | 否 | Redis 端口，默认 `6379` |
| `REDIS_PASSWORD` | 否 | Redis 密码 |
| `REDIS_DB` | 否 | Redis 库号，默认 `0` |
| `AI_API_URL` | 否 | Python aiapi 地址，默认 `http://host.docker.internal:8000` |
| `AI_INTERNAL_KEY` | 否 | 与 aiapi 约定的内部密钥 |
| `AI_RATE_LIMIT_MAX_REQUESTS` | 否 | AI 限流次数，默认 `10` |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | 否 | AI 限流窗口（秒），默认 `60` |
| `AI_RATE_LIMIT_KEY_PREFIX` | 否 | AI 限流 Redis Key 前缀 |
| `RSA_PUBLIC_KEY` / `RSA_PRIVATE_KEY` | 否 | RSA 密钥对（登录密码加解密） |
| `EMPLOYEE_BANK_CARD_KEY` | 否 | 员工银行卡 AES 加密密钥 |
| `JPUSH_APP_KEY` / `JPUSH_MASTER_SECRET` | 否 | 极光推送配置，未配置则跳过推送 |
| `BILLING_LEGACY_TYPE_FALLBACK` | 否 | 旧账单分类字段兼容开关 |
| `LOG_LEVEL` | 否 | 日志级别 |

---

## 本地启动

```bash
# 1. 安装依赖
pnpm install

# 2. 准备数据库：执行 sql/ 下的建表脚本，并配置 .env

# 3. 开发模式（热更新）
pnpm start:dev

# 4. 普通启动
pnpm start

# 5. 生产模式（先构建）
pnpm build
pnpm start:prod
```

启动后：

- 服务地址：`http://localhost:3000`
- API 文档：`http://localhost:3000/api-docs`
- 监控指标：`http://localhost:3000/api/metrics`

> Swagger 文档受保护：需要先访问文档页的登录入口（`POST /api-docs/login`，使用业务账号密码）获取 Cookie，或在请求中携带有效 JWT（`x-access-token` / `Bearer` / `?token=`）。

---

## 构建与部署

### Docker

`Dockerfile` 为运行时镜像，**要求先在本地或 CI 执行 `pnpm build` 生成 `dist/`**：

```bash
pnpm build
docker build -t nestjs-api .
docker run -d -p 3000:3000 -v /data/uploads:/api/uploads --env-file .env nestjs-api
```

- 容器内工作目录：`/api`
- 持久化目录：`/api/uploads`
- 启动方式：`pm2-runtime ecosystem.config.js --env production`

### PM2（裸机）

```bash
pnpm build
pm2 start ecosystem.config.js --env production
# 或
pm2 start dist/main.js --name "api" --env production --instances 1 --exec-mode fork
```

---

## 测试

```bash
# 单元测试
pnpm test

# 清除缓存后运行
pnpm test --clearCache && pnpm test

# 监听模式
pnpm test:watch

# 覆盖率
pnpm test:cov

# E2E
pnpm test:e2e
```

覆盖的核心对象包括：用户服务、家庭服务、账单服务、博客服务与仓储、员工服务、审核 E2E、AI 限流守卫、权限缓存、缓存工具、指标工具、日志与精确计算工具等。

---

## SQL 脚本

`sql/` 目录包含建表与初始化脚本，按需执行：

- `ddl/`、`dml/`：基础结构与数据
- `blog-tables.sql`、`blog-menu.sql`：博客表与菜单
- `billing-category-tables.sql`、`billing-category-menu.sql`：账单分类
- `file-menu.sql`、`file-user-id.sql`、`file-address-type.sql`：文件模块
- `architecture-menu.sql`、`app-menu.sql`：组织架构 / 应用菜单
- `reset-user-passwords.sql`：重置用户密码

---

## 开发约定

1. **分层**：Controller 只做参数与路由，业务逻辑在 Service，数据库访问统一放在 Repository；Service 不直接使用 TypeORM Repository / DataSource。
2. **事务**：跨表事务下沉到 Repository，统一使用 `dataSource.transaction()`。
3. **DTO / VO**：入参必须定义 DTO 并加校验；存在敏感字段（密码、Token）时用 VO 显式映射输出。
4. **权限**：新增需要控制的接口时标注 `@RequirePermission('domain:action')`，并在 `api-permission.constants.ts` 补充中文名。
5. **时间**：数据库时间字段统一秒级时间戳，使用 `getTimeInt()`。
6. **主键**：业务表默认 `nanoid(16)`，与前端契约保持一致。
7. **响应**：不要手动包装 `{ code, message, data }`，交给全局拦截器；流式响应除外。
8. **缓存**：优先使用 `CacheUtil.getOrSet()`，并保证缓存故障可降级。
9. **日志**：使用 `AppLogger` 并携带 `requestId`，避免在 Service 中直接 `console.log`。
10. **接口前缀**：业务接口统一以 `/api/` 开头。

---

## License

UNLICENSED — 内部项目，未经授权请勿外传。
