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
| Phase 6 | 测试补全（Service + Repository 单测，覆盖率 70-80% + E2E） | ⏳ 待做 | — |
| Phase 7 | 性能与监控（CacheUtil、N+1 批量查询、监控指标） | ⏳ 待做 | — |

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

## 验证方式

- `pnpm build` ✅ / `pnpm test`（7 suites / 42 tests）✅ / 启动抽查（/api/hello、/api/user/query、/api/category/tree、登录+权限链路）✅
- ⚠️ 存量 lint 债务：全仓约 88+ 处 prettier/未用变量错误（重构前就存在），本重构**只保证所改文件零错误**，未做全仓格式化以免产生无关 diff。
