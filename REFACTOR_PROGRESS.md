# nestjs-api 重构进度追踪

> 分支：`refactor/phase-1-infrastructure`（基分支 `dev/ie/micrapp`）
> 依据：5 阶段重构计划（阿里 Java 规范思想），先后端后前端（前端按阿里前端规范 / Flutter 规范）。

## 统一响应格式（前端兼容性结论）

flutter-app / vite-react-admin / chat-window / vite-blog 全部只读 `code === 200`、`message`、`data`，无任何 `msg` 读取；`code:0`/`code:201` 分支为死代码。
统一后成功：`{ code:200, success:true, message, data, timestamp }`；错误：`{ code, success:false, message, data:null, timestamp, path }`。

## 进度表

| 阶段 | 内容 | 状态 | 提交 |
|------|------|------|------|
| Phase 1 | 统一响应格式（ErrorCode + BaseResponseVo + 修复 4 个手动包装控制器 + 删除死代码 utils/auth.ts） | ✅ 完成 | `33db721` |
| Phase 2 | 目录整理（filter → common/filters、interceptor → common/interceptors）+ 路径别名对齐（tsconfig/jest） | ✅ 完成 | `0d786e8` |
| Phase 3 | 统一日志（RequestLoggerMiddleware 注入 requestId + AppLogger + 收敛拦截器日志） | ✅ 完成 | `6a34508` |
| Phase 4 | Repository 模式 — 全部 19 个业务模块迁移完成（User/Family/Billing/Blog/Resource/Role/ai/auth/notification/api-permission/category/quickCode/app/permission-sync/permission-cache/file/websocket-group/architecture/audit）。Service 不再直接触碰 TypeORM Repository/DataSource；跨表事务下沉 repository 层；手写事务统一为 dataSource.transaction | ✅ 完成 | `5f1eb1f` `52db461` `4c4ff1a` `7af36a4` `d92b641` `2d52b4b` `ce013be` `cb98a61` `1e4c1fb` `2a7ba48` `810a0db` `7034423` `60df1cb` |
| Phase 5 | 控制器瘦身 + DTO/VO 分离 + 自定义装饰器（@CurrentUser/@Log/@RequirePermission） | ✅ 完成 | `b282fe9` `a813de5` |
| Phase 6 | 测试补全（Service + Repository 单测，覆盖率 70-80% + E2E） | ✅ 完成 | `(Phase 6 单测)` |
| Phase 7 | 性能与监控（CacheUtil、N+1 批量查询、监控指标） | ✅ 完成 | `42575b2` |

## Phase 4 完成情况（Repository 模式，全部 19 个模块）

- **模板**：User（`5f1eb1f`）→ Family（`52db461`）→ Billing（`4c4ff1a`）→ Blog（`7af36a4`）→ Resource（`d92b641`）→ Role（`2d52b4b`）
- **小模块**：ai/audit/auth 部分（`ce013be`）→ category/quickCode/app（`cb98a61`）→ permission-sync/permission-cache（`1e4c1fb`）→ file（`2a7ba48`）→ websocket group（`810a0db`）
- **大模块收尾**：architecture + audit（`7034423`）——含审核状态机事务经 repository.transaction() 回调 EntityManager 调用事务内数据操作，通知副作用保留在 service
- **残留清理**：全量 lint --fix 格式 + 死代码（`60df1cb`）
- 顺手删除死代码：`family.service.ts` 的 `findAllWithOwnerRaw`、`group.service.ts` 的 `onlineIds` 死参数等

## Phase 5 进行情况（控制器瘦身）

- **装饰器**（`b282fe9`）：新增 `src/common/decorators/current-user.decorator.ts`（`AuthUser` 接口 + `@CurrentUser`/`@CurrentUserId`）与 `log.decorator.ts`（方法级操作日志）
- **39 处 @Req() 清扫**：13 个控制器（architecture/resource-module/ai/file/api-permission/role/billing/family/notification/chat/blog/user/audit）全部替换为装饰器注入，`req.user` 提取样板清零
- **修复 3 处潜伏 bug**：`role.create`/`role.assignUsersToRole`、`family.createFamily` 误用 `(req.user).userId`（JWT 注入的是 `id`，`userId` 恒为 undefined），现统一 `@CurrentUserId()` 取 `.id`
- 顺手移除死代码：family 的 `ParseUUIDPipe`、user 的 `AuthGuard`/`ApiBearerAuth`/`UnauthorizedException`、billing 的 `UseGuards`（均未使用）
- **VO 分离**（`a813de5`）：保守策略，字段名与前端契约保持一致（`code===200`/`message`/`data`）。以 user 模块为样板：新增 `UserVo` 显式字段映射，实体 `appRefreshToken` 加 `select:false`，`findAll`/`findOne` 返回 VO，移除 `pwd`/`appRefreshToken` 下发。
  - **决策**：其余模块实体即业务形状（无敏感字段/内部列），创建同构 VO 属纯仪式且有回归风险，故不再逐模块铺开——用户模块是唯一存在内部字段透传风险（`appRefreshToken` 明文下发）的模块，已修复。

## Phase 6 进行情况（测试补全）

- **目标达成**：核心模块（user/family/billing/blog）service+repository 聚合覆盖率从 **4.99% → 90.34%**（statements；lines 91.69%，funcs 92.3%），远超 70-80% 目标。
- **新增 7 个 spec**：
  - `blog.service.spec`（40 tests）—— 文章/专题/评论/互动/管理端全业务分支，含 decorateArticles 空列表短路、myFavorites 收藏时间倒序、likeStates 去重
  - `blog.repository.spec`（20 tests）—— QueryBuilder 链 + dataSource.transaction 事务（createCommentTx / toggleArticleLike / toggleFavorite / softDeleteTopicWithArticles）
  - `user.repository.spec`（13 tests）/ `family.repository.spec`（7 tests）/ `family-member.repository.spec`（7 tests）/ `billing.repository.spec`（8 tests）
  - `qr-login.service.spec`（22 tests）—— Redis 扫码会话状态机全状态流转
- **扩展 3 个既有 spec**：user.service（22）、family.service（30）、billing.service（12），补齐 create/update/remove/login/register/audit/removeMember/batchInvite 等分支
- **E2E**：新增 `test/business-crud.e2e-spec.ts`（与既有 auth/audit e2e 同约定：受保护路由 401 断言可离线验证；CRUD 冒烟需真实 DB + 预置账号）
- **顺手修复**：user.service.spec 中 create 的失效双参调用（Phase 5 签名变更遗留）
- 验证：`pnpm build` ✅ / `pnpm test`（14 suites / 201 tests）✅ / `tsc --noEmit` ✅ / 改动文件 lint 0 error

## Phase 7 进行情况（性能与监控）

- **CacheUtil**（`src/common/utils/cache.util.ts`）：通用 Redis 缓存工具，提炼 QuickCodeCacheService 的 get→miss→查库→setex 模式为 `getOrSet`（Read-Through + loader 回源）/ `get` / `set` / `del` / `delPattern`。所有 Redis 操作容错降级（缓存故障不影响业务主流程）。注册进全局 `RedisModule`（providers + exports），任意模块可直接注入。默认 TTL 1h，可自定义。
- **监控指标**（不引入 prom-client 依赖）：
  - `MetricsService`（`src/common/utils/metrics.util.ts`）— 内存累加器，渲染 Prometheus 文本格式：状态码分组计数器、有界耗时直方图（11 桶）、按路由 count/sum/max
  - `MetricsInterceptor`（`src/common/interceptors/metrics.interceptor.ts`）— 全局拦截器，`APP_INTERCEPTOR` 注册，每个请求记状态码 + 耗时
  - `MetricsController`（`src/common/metrics/`）— `GET /api/metrics`（`@Public()` + `@Res()` 直写纯文本，绕过 TransformInterceptor 的 JSON 包装，与 ai.controller 流式响应同策略）
  - 启动抽查：`/api/hello` 正常 `{code:200,...}`，`/api/metrics` 正确输出 Prometheus 文本且含 `GET /api/hello`、`GET /api/metrics` 两条路由指标 ✅
- **N+1 批量查询**：全量审计 service 层循环内数据库查询。剩余循环均为有界/单次查询（category/quickCode 的树重建递归、architecture 的成环检测游标、role 批量加角色后的 Redis 缓存清除），不构成 N+1。**修复 1 处真实 N+1**：`family.batchInviteToFamily` 对 N 个用户逐条 `findByUserAndFamily` → 新增 `FamilyMemberRepository.findByFamilyAndUsers`（单条 IN 查询），service 用 Map 聚合。
- **新增测试**：`cache.util.spec`（9）+ `metrics.util.spec`（8）+ `family-member.repository.spec` 批量查询 2 例 + `family.service.spec` 批量邀请改为断言单次批量查询。16 suites / 225 tests。
- 验证：`pnpm build` ✅ / `tsc --noEmit` ✅ / `pnpm test`（16 suites / 225 tests）✅ / 改动文件 lint 0 error

## 验证方式

- `pnpm build` ✅ / `pnpm test`（16 suites / 225 tests）✅ / 启动抽查（/api/hello、/api/metrics、/api/user/query、/api/category/tree、登录+权限链路）✅
- ⚠️ 存量 lint 债务：全仓约 88+ 处 prettier/未用变量错误（重构前就存在），本重构**只保证所改文件零错误**，未做全仓格式化以免产生无关 diff。测试文件 mock 驱动的 `no-unsafe-*` warning 属可接受项。
