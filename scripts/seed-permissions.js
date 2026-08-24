// 一次性种子脚本：为 @RequirePermission 权限码建立 ELEMENT 资源（幂等，可重复执行）
// 用法：node __seed_perms.js  （需在 nestjs-api 目录下运行）
const mysql = require('mysql');
const fs = require('fs');
const env = fs.readFileSync('.env', 'utf8');
const get = (k) => (env.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1];
const conn = mysql.createConnection({
  host: get('DB_HOST') || 'localhost',
  port: +(get('DB_PORT') || 3306),
  user: get('DB_USERNAME') || 'root',
  password: get('DB_PASSWORD') || '',
  database: get('DB_DATABASE'),
});
const q = (s) => new Promise((r, j) => conn.query(s, (e, rows) => (e ? j(e) : r(rows))));
const esc = (v) => conn.escape(v);

// [pid, 中文名, 权限码] —— pid 为 `system` 系统下对应 PAGE/MENU 的 id
const PERMS = [
  ['9C1vsoMOsMy9EtsY', '用户管理', 'user:manage'],
  ['pOW9IRPPLD2WTNk1', '创建角色', 'role:create'],
  ['pOW9IRPPLD2WTNk1', '编辑角色', 'role:update'],
  ['pOW9IRPPLD2WTNk1', '删除角色', 'role:delete'],
  ['pOW9IRPPLD2WTNk1', '角色授权资源', 'role:resource:assign'],
  ['pOW9IRPPLD2WTNk1', '角色绑定用户', 'role:users:assign'],
  ['4bR0TaI7MX9mGkm3', '新增资源', 'resource:create'],
  ['4bR0TaI7MX9mGkm3', '编辑资源', 'resource:update'],
  ['4bR0TaI7MX9mGkm3', '删除资源', 'resource:delete'],
  ['9IX2UlfziWvzV4Ey', '新增资源模块', 'resource-module:create'],
  ['9IX2UlfziWvzV4Ey', '编辑资源模块', 'resource-module:update'],
  ['9IX2UlfziWvzV4Ey', '删除资源模块', 'resource-module:delete'],
  ['archMenu0801', '新增架构', 'architecture:create'],
  ['archMenu0801', '编辑架构', 'architecture:update'],
  ['archMenu0801', '删除架构', 'architecture:delete'],
  ['archMenu0801', '管理架构成员', 'architecture:users:assign'],
  ['19qnI_V3I09Q6dvI', '新增账单', 'billing:create'],
  ['19qnI_V3I09Q6dvI', '编辑账单', 'billing:update'],
  ['19qnI_V3I09Q6dvI', '删除账单', 'billing:delete'],
  ['ykHaZm9Ini-2yxJi', '审核模板管理', 'audit:manage'],
  ['DPbpppk3f4zVEEh_', '快码维护', 'quickCode:manage'],
  ['appMgmtMenu0801', '应用/版本管理', 'app:manage'],
  ['blogArtPage0801', '博客后台管理', 'blog:admin'],
  ['Hm9uvjSnAwsJCp4y', '分类管理', 'category:manage'],
];

(async () => {
  // 校验 pid 存在
  const ids = [...new Set(PERMS.map(([pid]) => pid))];
  const rows = await q(`SELECT id FROM resource WHERE id IN (${ids.map((i) => esc(i)).join(',')})`);
  const exist = new Set(rows.map((r) => r.id));
  const missing = ids.filter((id) => !exist.has(id));
  if (missing.length) {
    console.error('以下 pid 不存在，请核对后重试:', missing);
    process.exit(1);
  }

  let inserted = 0;
  const ts = Math.floor(Date.now() / 1000);
  for (let i = 0; i < PERMS.length; i++) {
    const [pid, name, code] = PERMS[i];
    const id = 'perm_' + code.replace(/[^a-zA-Z0-9_]/g, '_');
    const sql =
      `INSERT IGNORE INTO resource
       (id, pid, resource_name, resource_code, resource_path, type, resource_type, system, icon, sort, create_time, update_time, enabled)
       VALUES (${esc(id)}, ${esc(pid)}, ${esc(name)}, ${esc(code)}, NULL, 'ELEMENT', 'PC', 'system', NULL, ${i + 1}, ${ts}, ${ts}, 'Y')`;
    const res = await q(sql);
    if (res.affectedRows > 0) {
      inserted++;
      console.log(`✓ ${code}  -> ${id} (挂在 ${name} 下)`);
    } else {
      console.log(`- ${code}  已存在，跳过`);
    }
  }
  console.log(`\n完成：新增 ${inserted} 个 ELEMENT，共 ${PERMS.length} 个权限码。`);
  conn.end();
})().catch((e) => {
  console.error('出错:', e.message);
  conn.end();
  process.exit(1);
});
