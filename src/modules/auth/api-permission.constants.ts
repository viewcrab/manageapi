// src/modules/auth/api-permission.constants.ts
/**
 * 接口权限码 → 中文显示名（默认值）。
 *
 * 说明：
 * - 权限码本体由后端 @RequirePermission 自动扫描生成（PermissionSyncService 启动同步），
 *   这里只负责「默认中文名」：新权限码首次同步时写入 resource.resource_name，
 *   之后可在「接口权限管理」页编辑，编辑后的名称以 resource 表为准（不会被本字典覆盖）。
 * - 若新加的权限码不在本字典里，则默认显示名 = 权限码本身，可在管理页补充中文名。
 */
export const CODE_NAMES: Record<string, string> = {
  // 角色模块
  'role:create': '创建角色',
  'role:update': '更新角色',
  'role:delete': '删除角色',
  'role:resource:assign': '分配菜单权限',
  'role:users:assign': '分配角色用户',
  'role:api-permission:assign': '分配接口权限',
  // 用户模块
  'user:manage': '用户管理',
  // 菜单资源模块
  'resource:create': '创建菜单资源',
  'resource:update': '更新菜单资源',
  'resource:delete': '删除菜单资源',
  // 资源模块
  'resource-module:create': '创建资源模块',
  'resource-module:update': '更新资源模块',
  'resource-module:delete': '删除资源模块',
  // 组织架构模块
  'architecture:create': '创建组织架构',
  'architecture:update': '更新组织架构',
  'architecture:delete': '删除组织架构',
  'architecture:users:assign': '分配架构用户',
  // 账单模块
  'billing:create': '创建账单',
  'billing:update': '更新账单',
  'billing:delete': '删除账单',
  // 账单分类（后台管理端）
  'billing:category:manage': '账单分类管理',
  'billing:category:create': '新增账单分类',
  'billing:category:update': '编辑账单分类',
  'billing:category:delete': '删除账单分类',
  // 审核模块
  'audit:manage': '审核管理',
  // 应用模块
  'app:manage': '应用管理',
  // 博客模块
  'blog:admin': '博客后台管理',
  // 分类模块
  'category:manage': '分类管理',
  // 快捷码模块
  'quickCode:manage': '快捷码管理',
  // 员工管理模块
  'employee:create': '创建员工',
  'employee:update': '更新员工信息',
  'employee:delete': '删除员工',
  'employee:manage': '员工管理',
};

/**
 * 域（权限码冒号前段）→ 中文名，用于「接口权限」分组标题，如「用户模块(user)」。
 */
export const DOMAIN_NAMES: Record<string, string> = {
  role: '角色模块',
  user: '用户模块',
  resource: '菜单资源模块',
  'resource-module': '资源模块',
  architecture: '组织架构模块',
  billing: '账单模块',
  audit: '审核模块',
  app: '应用模块',
  blog: '博客模块',
  category: '分类模块',
  quickCode: '快捷码模块',
  employee: '员工管理模块',
};
