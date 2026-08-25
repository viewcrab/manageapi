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
| Phase 4 | Repository 模式 — User 模块模板（user.repository.ts + user.service 注入重构 + register 去事务 + 死代码清理） | ✅ 完成 | `5f1eb1f` |
| Phase 5 | 控制器瘦身 + DTO/VO 分离 + 自定义装饰器（@CurrentUser/@Log/@RequirePermission） | ⏳ 待做 | — |
| Phase 6 | 测试补全（Service + Repository 单测，覆盖率 70-80% + E2E） | ⏳ 待做 | — |
| Phase 7 | 性能与监控（CacheUtil、N+1 批量查询、监控指标） | ⏳ 待做 | — |

## Phase 4 后续迁移队列（Repository 模式，逐个模块）

Family → Billing → Blog → Resource → Role → 其余 14 个 service。
顺手删除死代码：`family.service.ts` 的 `findAllWithOwnerRaw`。

## 验证方式

- `pnpm build` ✅ / `pnpm test`（7 suites / 42 tests）✅ / 启动抽查（/api/hello、/api/user/query、/api/category/tree、登录+权限链路）✅
- ⚠️ 存量 lint 债务：全仓约 88+ 处 prettier/未用变量错误（重构前就存在），本重构**只保证所改文件零错误**，未做全仓格式化以免产生无关 diff。
