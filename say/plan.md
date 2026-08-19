# 「架构」（组织架构）功能执行计划

> 目标仓库：`nestjs-api`（后端）、`vite-react-admin`（管理端）、`chat-window`（Web 聊天端）、`flutter-app`（移动端）
> 说明：实体/模块统一命名 **Architecture（架构/组织单元）**，表 `architecture` + `architecture_user`，接口前缀 `/api/architecture`，路由 `/architecture`。
> 已确认：架构为 **树形层级**（`parentId` 嵌套）；用户可挂在 **多个** 架构下；flutter-app 与 chat-window 都要加"查看架构"。

---

## 一、需求与范围

| # | 需求 | 落点项目 |
|---|------|---------|
| 1 | 后端提供架构树 CRUD、成员指派、我的架构/成员查询接口 | nestjs-api |
| 2 | 管理端：架构树管理（增/改/删/新增子架构）+ 给架构添加/移除成员 | vite-react-admin |
| 3 | Web 聊天端：查看"我的架构"，点击架构查看其下成员，点成员进聊天 | chat-window |
| 4 | 移动端：查看"我的架构"，点击架构查看其下成员，点成员进聊天 | flutter-app |
| 5 | 管理端菜单树出现"组织架构"菜单 | nestjs-api 菜单种子 + vite-react-admin |

---

## 二、数据模型设计

### 2.1 `architecture`（架构树节点表）

> 照 `src/modules/family/entities/family.entity.ts` 惯例编写。

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | varchar(16) PK | `nanoid(16)`，`@PrimaryColumn` |
| `name` | varchar(100) | 架构名称，`@Column({ length: 100, name: 'name' })` |
| `parentId` | varchar(16) nullable | 父架构 id（空=根节点），`@Column({ nullable: true })` + `@ManyToOne(() => Architecture, a => a.children)` |
| `ownerId` | varchar(16) | 创建人/负责人，`@Column()` + `@ManyToOne(() => User)` |
| `avatar` | text nullable | 图标/头像 URL |
| `desc` | varchar(500) nullable | 描述 |
| `createTime` | int unsigned | `default: getTimeInt()` |
| `updateTime` | int unsigned | `default: getTimeInt()` |
| （关系）`children` | OneToMany | `@OneToMany(() => Architecture, a => a.parent)` |
| （关系）`members` | OneToMany | `@OneToMany(() => ArchitectureUser, au => au.architecture)` |

### 2.2 `architecture_user`（用户-架构多对多 join 表）

> 照 `src/modules/family/entities/family.member.entity.ts`（干净的 join 模式：一个 `@PrimaryColumn` + 两个裸外键 + `ManyToOne`，**不要照抄** `role-resource.entity.ts` 的历史遗留写法）。

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | varchar(16) PK | `nanoid(16)` |
| `architectureId` | varchar(16) | 裸外键 + `@ManyToOne(() => Architecture)` |
| `userId` | varchar(16) | 裸外键 + `@ManyToOne(() => User)` |
| `role` | varchar(16) | `'owner' | 'admin' | 'member'`，default `'member'` |
| `enabled` | char(1) | `'Y'/'N'`，default `'Y'` |
| `createTime` | int unsigned | `default: getTimeInt()` |

- 唯一性 `(architectureId, userId)`：按现有惯例（`role.service.assignUsersToRole`）在 **service 层去重**，不加 DB 唯一约束。
- 主键一律 `nanoid(16)`，时间一律 `getTimeInt()` 秒级时间戳。

---

## 三、后端接口设计（nestjs-api）

- 全部接口：`@Controller('/api/architecture')` + `@UseGuards(AuthGuard('jwt'))` + `@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))`，当前用户从 `req.user.id` 取（JwtStrategy 注入 `{ id, userCode, mobile, token }`）。
- 响应由全局 `WrapResponseInterceptor` 自动包装为 `{ data, code: 200, message: 'success' }`；分页返回普通对象 `{ list, total, page, pageSize }`，Swagger 用 `PaginatedVo` 标注。
- 权限按现有 family 惯例：后端仅要求登录，管理页可见性靠前端菜单 PermissionGuard（见"风险与注意点"）。

| 方法 | 接口 | 用途 | 要点 |
|------|------|------|------|
| POST | `/api/architecture/create` | 创建架构 | body `{ name, parentId?, avatar?, desc? }`；创建人自动成为 `owner` 并插入一条 role=`owner` 的 `architecture_user` |
| POST | `/api/architecture/update` | 更新架构 | body `{ id, name?, parentId?, avatar?, desc? }`；**防环**：parentId 不能是自身或其后代 |
| DELETE | `/api/architecture/delete/:id` | 删除架构 | **有子节点则拒绝删除**；无子节点则级联删除 `architecture_user` |
| GET | `/api/architecture/tree?keyword=` | 全量架构树（管理端） | `buildTree()` 内存建树，每节点带 `memberCount`（批量 count 防 N+1，照 family）；keyword 模糊过滤 name |
| GET | `/api/architecture/my` | 我的架构树（客户端） | 取当前用户为已启用成员（`enabled='Y'`）的节点集合，向上补祖先链，`buildTree()` 后剪枝，每节点带 `memberCount` |
| GET | `/api/architecture/:id/members?page=&pageSize=` | 架构下成员（分页） | 返回用户信息 `{ id, userCode, name, nickname, avatar, mobile, role, joinTime }`（join `User`，取成员表中字段） |
| POST | `/api/architecture/:id/users` | 批量添加成员 | body `{ userIds: string[] }`；跳过已存在、跳过本人兜底 |
| DELETE | `/api/architecture/:id/users/:userId` | 移除成员 | 删除 `architecture_user` 记录 |

> 可选增强（本期可不做）：`GET /api/architecture/:id/members?recursive=true` 聚合子节点成员。

### service 关键实现点

1. **建树工具** `buildTree(list)`：内存 `Map<id, node>` 按 `parentId` 组装 `children`，返回根节点数组（照 `resource.service.ts` 的 buildTree 思路）。
2. **我的架构树**：查 `architecture_user`（`userId = 当前用户` 且 `enabled='Y'`）得到 `architectureId` 集合 → 取这些架构 + 递归补 `parent` 祖先链 → `buildTree` 剪枝，只保留包含该用户成员关系的路径。
3. **memberCount 防 N+1**：`architecture_user` 按 `architectureId` `GROUP BY` 批量统计后组装（照 family 的成员数批量查询）。
4. **assignUsers 去重**：先 `find` 该架构已有 `userId` 集合，过滤后批量 `save`，同事务 `dataSource.createQueryRunner()`（照 family.create 事务写法）。

### 文件清单（后端）

```
src/modules/architecture/
├── entities/architecture.entity.ts
├── entities/architecture-user.entity.ts
├── dto/architecture.dto.ts          # Create/Update/Query/Assign 等 DTO + 校验
├── architecture.service.ts
├── architecture.controller.ts
├── architecture.module.ts           # TypeOrmModule.forFeature([Architecture, ArchitectureUser]) + imports:[UserModule]
└── architecture.service.spec.ts     # 单测（照 family.service.spec.ts）
```

- `src/app.module.ts`：imports 数组追加 `ArchitectureModule`（实体自动扫描 `*.entity.ts`，无需逐个列出）。
- 菜单种子 `sql/architecture-menu.sql`（照 `sql/file-menu.sql` 写法，见下）。

### 菜单种子 SQL（`sql/architecture-menu.sql`）

```sql
-- 1. resource 表新增"组织架构"PAGE，挂在"系统管理"(Hm9uvjSnAwsJCp4y) 下
INSERT INTO `resource` (id, pid, resource_name, resource_code, resource_path,
  type, resource_type, system, icon, create_time, sort, update_time, create_user, update_user, enabled, extend)
VALUES ('archMenu0801', 'Hm9uvjSnAwsJCp4y', '组织架构', 'architecture:manage', '/architecture',
  'PAGE', 'PC', 'system', 'icon-team',   -- icon-team 在 menu.utils.ts iconMapping 已存在(TeamOutlined)
  UNIX_TIMESTAMP(), 7, UNIX_TIMESTAMP(), 'admin', 'admin', 'Y', NULL)
ON DUPLICATE KEY UPDATE resource_name=VALUES(resource_name), resource_path=VALUES(resource_path),
  icon=VALUES(icon), enabled='Y';

-- 2./3. 分别给 主席(ADMIN, oprsZkzJ7GSx_Dpk) 与 省长(NORMAL, glyu3E_zhot20Aoc) 追加授权
UPDATE `role_resource` SET `resource_ids` = CONCAT(`resource_ids`,
  IF(LOCATE('archMenu0801', `resource_ids`) > 0 OR RIGHT(`resource_ids`,1)='', '', ','), 'archMenu0801')
WHERE `role_id` = 'oprsZkzJ7GSx_Dpk' AND LOCATE('archMenu0801', `resource_ids`) = 0;
-- 同上 role_id = 'glyu3E_zhot20Aoc'
```

> 关键约束：`resource_path` 必须 = `/architecture`，与 vite-react-admin 前端路由（由 `architecture.subpage.tsx` 文件名生成）完全一致，否则菜单点击 404/403。

---

## 四、实施步骤（按依赖顺序）

### Phase 1 · 后端 nestjs-api

1. 新建 `src/modules/architecture/entities/architecture.entity.ts` 与 `architecture-user.entity.ts`（照 family 实体，字段见第二节）。
2. 新建 `dto/architecture.dto.ts`：
   - `CreateArchitectureDto`：`name` 必填（`@IsNotEmpty`/`@IsString`/`@MaxLength(100)`），`parentId/avatar/desc` 可选。
   - `UpdateArchitectureDto`：`id` 必填 + 以上可选字段。
   - `AssignUsersDto`：`userIds: string[]`（`@IsArray` + `@ArrayNotEmpty`）。
3. `architecture.service.ts`：
   - `create(dto, operatorId)`：事务内插 `architecture` + 插 `architecture_user(owner, role='owner')`。
   - `update(dto)`：防环校验（`isDescendant(parentId, id)` 深查）。
   - `delete(id)`：查子节点数，>0 抛 `BadRequestException('请先删除子架构')`；事务删除成员记录 + 节点。
   - `getTree(keyword?)`、`getMyTree(userId)`、`getMembers(id, page, pageSize)`、`assignUsers(id, userIds)`（去重）、`removeUser(id, userId)`。
4. `architecture.controller.ts`（照 family.controller.ts，`@ApiTags('架构')`，Swagger 标注用 `PaginatedVo`）。
5. `architecture.module.ts` + 注册进 `app.module.ts`。
6. 写 `sql/architecture-menu.sql`，导入 `itv_all` 库。
7. 单测 `architecture.service.spec.ts`（建树、防环、去重、级联删除）。
8. 验证：`pnpm start:dev`，Swagger `http://localhost:3000/api-docs` 手测全部接口；管理员登录后台可见菜单。

### Phase 2 · 管理端 vite-react-admin

> 落点：`src/pages/admin/base/architecture/`（照 family 页面套件）。

1. `src/types/architecture.d.ts`：`ArchitectureNode { id, name, parentId, ownerId, avatar, desc, memberCount, createTime, children? }`、DTO 类型、`ArchitectureMemberItem`、`ArchitectureIndoorCtrl`（global d.ts）。
2. `src/api/architecture.api.ts`（照 `family.api.ts`）：
   - `getArchitectureTree(keyword?)` → GET `/api/architecture/tree`
   - `createArchitecture(data)` → POST `/api/architecture/create`
   - `updateArchitecture(data)` → POST `/api/architecture/update`
   - `deleteArchitecture(id)` → DELETE `/api/architecture/delete/${id}`
   - `getArchitectureMembers({architectureId, page, pageSize})` → GET `/api/architecture/${id}/members`
   - `assignArchitectureUsers({architectureId, userIds})` → POST `/api/architecture/${id}/users`
   - `removeArchitectureUser(architectureId, userId)` → DELETE `/api/architecture/${id}/users/${userId}`
3. `architecture.config.tsx`：
   - `getFormItems(treeData)`：`name`(Input)、`parentId`(TreeSelect，数据来自树，根可选"无")、`avatar`(Input)、`desc`(TextArea)。
   - `tableConfig.columns`：架构名称（Avatar+name）、`memberCount`（成员数）、`createTime`；operation：`addChild`(新增子架构)、`edit`、`members`(管理成员)、`delete`(带 confirm)。
   - `searchConfig`：`keyword`(Input)。
4. `architecture.subpage.tsx`（路由 `/architecture`）：
   - 用 `getArchitectureTree()` 拉全量树，直接作为 `ListTable` 的 `dataSource`（antd Table 原生支持 `children` 树形渲染，ListTable 已透传 `expandable`）。
   - `LayoutPage(header=SearchHeader, footerLeft=新增根架构按钮)` + `openFormDrawer` 增改；operation 走 `handleOperation`（`addChild` 预填 `parentId` 打开抽屉）。
   - 挂 `<ArchitectureIndoor ref={indoorRef} />`。
5. `architecture.indoor.tsx`（成员管理子页，照 family.indoor / role.indoor 的 `handleUser`）：
   - `forwardRef` + `useImperativeHandle` 暴露 `show(row)`。
   - 成员列表 `useList(getArchitectureMembers, { architectureId, ... })` + `ListTable`。
   - "添加成员"按钮：`showSelect({ type: 'user', selectType: 'checkbox', confirm: async (users) => { await assignArchitectureUsers({ architectureId, userIds: users.map(u => u.id) }); refresh(); } })`。
   - 行操作"移除"：`removeArchitectureUser(architectureId, userId)` + 刷新。
6. 验证：登录管理员 → 左侧"组织架构"菜单出现 → 树形表格增删改 → 指派/移除成员 → 成员列表刷新。

### Phase 3 · Web 聊天端 chat-window

> 落点：仿 ContactList / GroupInfoPanel。核心原则：所有新组件用**内联 style + antd**（zh_CN），复用全局 `UserDetailItem`。

1. `src/types/org.d.ts`：`ArchitectureNode { id, name, parentId, memberCount, children? }`（global d.ts）。
2. `src/api/architecture.api.ts`（照 `chat.api.ts` 的 `ApiWrap<T>` + `as` 模式）：
   - `getMyArchitectures()` → GET `/api/architecture/my`
   - `getArchitectureMembers(architectureId, { page, pageSize })` → GET `/api/architecture/${id}/members`
3. `src/components/chat/OrgList.tsx`：
   - props：`{ onPickArchitecture: (node) => void }`。
   - 拉 `getMyArchitectures()`；树形渲染（缩进 + 展开/收起 小箭头），每行：名称 + 成员数；点击节点 → `onPickArchitecture(node)`。
   - loading `Spin`、空态 `Empty`、错误重试，照 ContactList。
4. `src/components/chat/OrgInfoPanel.tsx`（仿 GroupInfoPanel 右滑面板，`PANEL_WIDTH=300`，absolute + translateX 过渡）：
   - props：`{ open, architectureId, architectureName, onClose, onPickUser }`。
   - 打开时 `getArchitectureMembers(id, { page:1, pageSize:100 })` → 成员 `List`：`Avatar + displayName + role Tag`。
   - 成员行点击 → 构造 `UserDetailItem`（`{ id: m.userId, userCode, name, avatar }`）→ `onPickUser(user)`。
5. `src/pages/chat/ChatPage.tsx` 集成：
   - `sideTab` 联合类型扩为 `'recent' | 'contacts' | 'ai' | 'org'`（第 65 行）。
   - 左侧图标栏追加第 4 个图标 `ApartmentOutlined`（Tooltip"组织架构"，选中态 `#4a90e2`）。
   - 渲染分支：`sideTab === 'org'` 时中列渲染 `<OrgList onPickArchitecture={...} />`，右区渲染 `<OrgInfoPanel open={...} ... />`；表头标题三元表达式同步扩展（原来只有 `'recent'?'最近会话':'通讯录'`）。
   - 成员点击进聊天：`onPickUser` 直接复用 `useChatSession` 的 `switchUser(u)`（无需新类型）。
6. 验证：登录 chat-window → 点"组织架构"图标 → 架构树 → 点架构 → 右滑成员面板 → 点成员开单聊。

### Phase 4 · 移动端 flutter-app

> 落点：**Home 底部导航新增第 5 个 Tab「架构」**。解包惯例：`res['code'] == 200` → `res['data']`；列表取 `data['list']`。

**新增 Tab 需同步改动 4 处**（照现有 4 Tab 结构，缺一不可；「架构」插到**第 3 位**，后续 Tab 顺延）：
- `home_controller.dart`：`tabs` 在 `contacts` 之后插入 `{'icon': …, 'label': 'architecture', 'sum': 0}`（新顺序：message → contacts → **architecture** → myapp → my）；`onInit` 里 `TabController(length: 5)`。
- `home_page.dart`：`TabBarView.children` 变为 `[TabMessage, TabContacts, TabArchitecture, MyAppView, MyView]`。
- `components/tab.dart`：`tabText()` 加 `'architecture'` 文案映射；`buildTab` 图标分支照 `contacts` 用 Material 图标 `Icons.account_tree_outlined`（避免改 AppIcon 自定义字体资产）。
- `lang.dart`：补 i18n key `'architecture': '架构'`、`'architectureMembers': '架构成员'`。

1. `lib/api/architecture.api.dart`（照 `user.api.dart` 写法，`import '../http/http.dart'` 用全局 `http`）：
   - `getMyArchitectures()` → `http.get('/api/architecture/my')`，返回 `response.data`。
   - `getArchitectureMembers(String id, {page, pageSize})` → `http.get('/api/architecture/$id/members', queryParameters: {...})`。
2. `lib/pages/home/components/architecture_controller.dart`（照 `contact_controller.dart` 模式）：
   - `GetxController`，状态：`RxList<ArchitectureNode> nodes`、`RxBool isLoading`。
   - `fetch()`：调 `getMyArchitectures` → 存节点（含 children）；`onInit` 拉取。
3. `lib/pages/home/components/tab_architecture.dart`（照 `tab_contacts.dart` 结构：`Scaffold` + `AppBar('架构')` + `Obx` 列表）：
   - 树形列表渲染（缩进 + 展开/收起小箭头），行：架构名 + 成员数；loading `CircularProgressIndicator`、空态"暂无架构"。
   - 点击架构 → `Get.toNamed('/architecture/members', arguments: { 'architectureId': id, 'architectureName': name })`。
4. `lib/pages/architecture/architecture_members_page.dart`（+ controller）：
   - `AppBar('架构成员')`，列表展示成员（照 `_buildUserItem` 样式：CircleAvatar + 名字 + 副标题）。
   - 点击成员 → `Get.toNamed('/chat', arguments: { 'userId': user.id, 'userName': user.name, 'userCode': user.userCode })`（照 `ContactController.openChat`）。
5. `lib/routes/routes.dart` 注册成员页路由（Tab 本身在 home_page 内嵌，无需路由）：
   ```dart
   GetPage(name: '/architecture/members', page: () => const ArchitectureMembersPage(), transition: Transition.rightToLeft),
   ```
6. 验证：登录 App → 底部第 3 个 Tab「架构」（顺序：消息/通讯录/架构/我的应用/我的）→ 架构树列表 → 点架构 → 成员列表页 → 点成员开单聊。

### Phase 5 · 联调与验收

1. 后端 `pnpm start:dev`，Swagger 全接口自测（含边界：重复加人、移动节点成环、删除有子节点、空树）。
2. 三端按上表"验证"步骤逐一走通：
   - 管理端建根架构 → 建子架构 → 指派成员（含多选、重复）→ 移除成员 → 删除（先删子）。
   - chat-window / flutter-app 各登录两个账号验证"我的架构"只出现已加入的架构。
3. 权限验证：NORMAL 角色账号也能进管理端"组织架构"菜单（按现有授权惯例全量授权）；未登录访问 `/api/architecture/*` 返回 401。
4. 性能：架构/成员数量大时确认 memberCount 批量查询无 N+1。

---

## 五、风险与注意点

1. **命名**：全链路用 `architecture`（对应用户用语"架构"），避免出现 `org/dept/team` 混用；flutter 端已有 `Global.orgId/orgName`（LMES 外部接口），与本功能无关，勿混用。
2. **权限模型**：后端**没有** RolesGuard，现有惯例是"后端仅 JWT 登录校验 + 管理页可见性靠前端菜单 PermissionGuard"（family 模块即如此）。本期沿用该惯例；如需后端强校验管理员身份，需另建 RolesGuard（超出本期范围，已记录为遗留项）。
3. **树形表格**：vite-react-admin 的 `ListTable` 已透传 antd Table 的 `dataSource` 与 `expandable`，`children` 树形渲染可直接用；移动端折叠视图为卡片，树形深度过深时体验一般，可接受。
4. **路由一致性**：`resource_path`（后端）/ 前端路由（`architecture.subpage.tsx` 文件名推导 `/architecture`）必须完全一致，否则菜单 404/403。
5. **防环**：`update` 改 `parentId` 时必须校验不指向自身/后代；`delete` 有子节点必须拒绝。
6. **重复成员**：`assignUsers` service 层去重；`architecture_user` 不加 DB 唯一约束（与现有 user_role 惯例一致）。
7. **i18n 与图标**：管理端菜单图标用 `icon-team`（iconMapping 已有）；chat-window 左侧图标用 antd `ApartmentOutlined`；flutter 需在 `lang.dart` 补 key，底部 Tab 图标用 Material `Icons.account_tree_outlined`（照 `contacts` 分支），避免改 AppIcon 字体资产。
8. **查询权限语义**：`GET /my` 只返回当前用户已加入的架构（含祖先链），`GET /:id/members` 默认任何登录用户可查（沿用 family 公开查询惯例）；如后续需要"仅本架构成员可见"再收紧。

---

## 六、测试清单

| 项 | 场景 | 预期 |
|----|------|------|
| 建树 | 创建根 + 子 + 孙 | `/tree` 返回正确嵌套 |
| 我的架构 | 用户加入 2 个不同分支 | `/my` 返回两条带祖先的剪枝树 |
| 指派成员 | 批量添加含重复 id | 去重，不重复插入 |
| 移除成员 | 移除后查询 | 成员列表不再包含 |
| 防环 | 把父节点移动到后代下 | 更新被拒，报错提示 |
| 删除约束 | 删除含子节点架构 | 拒绝并提示先删子 |
| 级联 | 删除叶子节点 | 该节点成员记录一并删除 |
| 菜单 | 执行 SQL 后管理员登录 | 左侧出现"组织架构" |
| 客户端 | 两端各自登录验证 | 只显示已加入架构，点成员可进聊天 |
