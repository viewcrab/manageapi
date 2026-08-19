# 项目架构说明：NestJS 全栈应用

## 1. 项目概述

这是一个基于 **NestJS** 构建的企业级全栈应用，采用 **模块化** 设计，集成了以下核心能力：

- **认证与授权**：JWT + RBAC（基于角色的访问控制），支持权限缓存（Redis）
- **即时通讯**：基于 [Socket.IO](https://socket.io/) 的 WebSocket 服务，支持单聊、群聊、历史消息、在线状态
- **文件管理**：上传（临时区）→ 确认入库（永久区）→ 生成访问地址（临时/永久令牌）
- **AI 代理**：NestJS 作为 BFF，鉴权后转发请求至 Python AI 服务（aiapi）
- **多端支持**：PC、App、小程序（资源权限按终端类型隔离）
- **基础设施**：MySQL（TypeORM）、Redis（缓存/会话/限流）、JWT、RSA 加密

------

## 2. 技术栈

| 分类      | 技术                                        |
| :-------- | :------------------------------------------ |
| 框架      | NestJS 11                                   |
| 数据库    | MySQL (TypeORM)                             |
| 缓存/会话 | Redis (ioredis)                             |
| 实时通信  | [Socket.IO](https://socket.io/) (WebSocket) |
| 认证      | Passport (JWT Strategy)                     |
| 加密      | RSA (node-forge), AES (crypto-js)           |
| 文档      | Swagger (OpenAPI)                           |
| 测试      | Jest (单元 + E2E)                           |
| 语言      | TypeScript                                  |

------

## 3. 目录结构与分层职责

text

```
src/
├── main.ts                     # 应用入口：全局管道/过滤器/拦截器/CORS/Swagger
├── app.module.ts               # 根模块：导入所有子模块、全局配置
├── common/                     # 通用组件
│   ├── decorators/             # 自定义装饰器（@Public, @RateLimit）
│   ├── guards/                 # 守卫（JwtAuthGuard, AiRateLimitGuard, JwtStrategy）
│   ├── interceptors/           # 拦截器（RateLimitHeaderInterceptor）
│   └── vo/                     # 通用视图对象（PaginatedVo）
├── config/                     # 配置文件（RSA 密钥）
├── controller/                 # 根控制器（/api/hello, /api/about）
├── service/                    # 根服务
├── entities/                   # 全局实体（User, Category, FileTemp）
├── filter/                     # 全局异常过滤器 + 响应包装拦截器
├── modules/                    # 业务模块（按领域划分）
│   ├── ai/                     # AI 代理模块
│   ├── app/                    # 应用管理模块
│   ├── auth/                   # 权限管理模块（角色/资源/缓存）
│   ├── billing/                # 账单模块
│   ├── category/               # 分类模块
│   ├── family/                 # 家庭模块
│   ├── file/                   # 文件管理模块
│   ├── quickCode/              # 快码模块（字典数据）
│   ├── redis/                  # Redis 模块（全局提供 REDIS_CLIENT）
│   ├── resource/               # 资源管理模块（菜单/页面/按钮权限）
│   ├── user/                   # 用户模块（登录/注册/扫码/权限）
│   └── websocket/              # WebSocket 模块（聊天/信令）
├── types/                      # 全局类型定义（.d.ts）
└── utils/                      # 工具函数（加密/日志/精确计算）
```



------

## 4. 核心模块详解

### 4.1 认证与授权 (Auth + User + Resource)

- **JWT 策略** (`jwt.strategy.ts`)：支持从 Header、Cookie、Query 提取 token，校验 `tokenType`（`temp`/`refershToken`），注入 `req.user`
- **JWT 守卫** (`jwt-auth.guard.ts`)：支持 `@Public()` 跳过认证
- **RBAC**：
  - `Resource`：菜单/页面/按钮（带 `system` + `resourceType` 终端隔离）
  - `Role`：角色（关联 `RoleResource` 表）
  - `UserRole`：用户关联角色
- **权限缓存** (`PermissionCacheService`)：Redis 缓存用户权限（15分钟），支持按角色批量失效

### 4.2 用户模块 (User)

- **登录**：RSA 加密传输密码，支持 `token` + `refreshToken` 双令牌
- **扫码登录**：基于 Redis 的会话管理（ticket 状态机：pending → scanned → confirmed）
- **在线状态**：通过 WebSocket 维护，支持多端登录（同一用户多设备同时在线）

### 4.3 文件管理 (File)

- **上传流程**：
  1. 上传 → 存至 `uploads/temp/{date}/` 并写入 `file_temp` 表（2小时过期）
  2. 确认入库 → 移动至 `uploads/permanent/{date}/` 并写入 `file_record` 表
  3. 生成访问地址（临时令牌 / 永久流地址），访问次数 +1
- **访问控制**：临时令牌（`file_access_token`）2小时过期；永久地址（`/api/file/perm-stream/:id`）无时限
- **定时清理**：每小时清理过期临时文件和访问令牌

### 4.4 即时通讯 (WebSocket)

- **架构**：NestJS WebSocket Gateway，基于 [Socket.IO](https://socket.io/)
- **消息存储**：64 张分片表（`chat_messages_0` ~ `chat_messages_63`），按用户 ID 哈希分片
- **单聊**：`sender`/`receiver` 存用户 `id`，支持多端同步
- **群聊**：
  - 群元数据：`chat_group` + 成员表 `chat_group_member`
  - 群消息同样写入分片表（`group_id` 作为分片键）
  - 群已读：基于 `last_read_time` 计算未读数
- **WebRTC 信令**：支持 `webrtc:connect`/`response`/`end`，用于音视频通话

### 4.5 AI 代理 (Ai)

- **职责**：NestJS 作为 BFF，JWT 鉴权后，将请求转发至 Python AI 服务（aiapi:8000）
- **限流**：`AiRateLimitGuard` 基于 Redis 限流（默认每用户每分钟 10 次）
- **流式响应**：绕过全局响应包装，直接透传 SSE 流

### 4.6 快码 (QuickCode)

- **用途**：字典数据（如 `PLATFORM`、`BILLING_TYPE`）
- **缓存**：按 `groupValue` 缓存至 Redis（1小时），减少数据库查询

------

## 5. 数据流向与关键设计

### 5.1 请求生命周期

text

```
HTTP Request
  → 全局 ValidationPipe（校验 DTO）
  → 全局 JwtAuthGuard（认证，@Public 跳过）
  → 路由守卫（如 AiRateLimitGuard）
  → 控制器（Controller）
  → 服务（Service）
  → 全局 WrapResponseInterceptor（包装 { code, data, message }）
  → 全局 HttpExceptionFilter（统一异常格式）
  → HTTP Response
```



### 5.2 文件上传流程

text

```
客户端上传 → multer 存至 temp 区 → 返回 tempId
  → 客户端调用 /confirm → 移动至 permanent 区 → 返回 fileId
  → 客户端调用 /access/:id → 生成 2 小时临时令牌 → 返回 /temp-stream/:tokenId
  → 浏览器访问临时地址 → 校验令牌 → 流式返回文件
```



### 5.3 WebSocket 消息流程

text

```
客户端连接 → 发送 USER_INFO（含 JWT）→ 服务端验证 → 加入在线列表
  → 发送 CHAT_MESSAGE（单聊/群聊）
  → 服务端落库（分片表）→ 推送给接收方所有在线设备
  → 发送方收到 CHAT_MESSAGE_SUCCESS 回执
```



### 5.4 权限数据流

text

```
用户登录 → JWT 签发
  → 请求受保护接口 → JwtAuthGuard 解析 token → req.user 注入
  → 权限校验（如 @Roles 或自定义守卫）
  → PermissionCacheService.getUserPermissions(userId) → Redis 缓存 → 若未命中则查 DB 并缓存
  → 返回权限列表 / 菜单树
```



------

## 6. 环境变量关键配置 (.env)

| 变量                          | 说明                                                   |
| :---------------------------- | :----------------------------------------------------- |
| `JWT_SECRET`                  | JWT 签名密钥                                           |
| `TOKEN_NAME`                  | 自定义 Header 中的 Token 名称（默认 `x-access-token`） |
| `REDIS_HOST/PORT/PASSWORD/DB` | Redis 连接配置                                         |
| `AI_API_URL`                  | AI 服务地址（Python）                                  |
| `AI_INTERNAL_KEY`             | NestJS → AI 服务的内部共享密钥                         |
| `LOG_LEVEL`                   | 日志级别（debug/warn/error）                           |
| `NODE_ENV`                    | 环境（development/production）                         |

------

## 7. 测试策略

- **单元测试**：`*.spec.ts`（Service 层为主，使用 Jest Mock）
- **E2E 测试**：`test/*.e2e-spec.ts`（Supertest 模拟 HTTP 请求）
- **覆盖模块**：Billing、Family、User、PermissionCache、RateLimitGuard 等

------

## 8. 重要设计决策

1. **多端登录**：一个用户可同时多设备在线（PC + App），消息和信令同步到所有设备
2. **消息分片**：64 张表避免单表过大，按用户 ID 或群 ID 哈希路由
3. **权限缓存**：Redis 缓存用户权限，角色变更时批量失效
4. **文件安全**：永久文件不暴露真实路径，通过令牌或流接口访问
5. **限流降级**：Redis 异常时采用降级策略（允许通过），避免服务完全不可用
6. **RSA 加密**：密码前端加密传输，后端使用私钥解密
7. **群聊已读**：基于 `last_read_time` 计算未读数，而非依赖 `isRead` 字段（避免海量更新）