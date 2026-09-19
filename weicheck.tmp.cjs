/**
 * weiapp Phase 3 契约验证：把钱多多改完后依赖的每个接口按真实调用跑一遍。
 * 用完即删的临时脚本。
 */
const crypto = require('crypto');
const mysql = require('mysql');
const path = require('path');
require('dotenv').config({ quiet: true, path: path.join(__dirname, '.env') });

const BASE = 'http://localhost:3000';
let pass = 0;
let fail = 0;
const ok = (m) => { pass++; console.log(`  ✓ ${m}`); };
const bad = (m, extra) => { fail++; console.log(`  ✗ ${m}${extra ? ` — ${extra}` : ''}`); };
const eq = (m, a, b) => (a === b ? ok(m) : bad(m, `期望 ${JSON.stringify(b)}，实得 ${JSON.stringify(a)}`));

function db(sql, params = []) {
  return new Promise((resolve, reject) => {
    const c = mysql.createConnection({
      host: process.env.DB_HOST, port: +process.env.DB_PORT,
      user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
    });
    c.query(sql, params, (e, r) => { c.end(); e ? reject(e) : resolve(r); });
  });
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 造一个能过 jwt.strategy 的 HS256 token（payload 字段照 user.service 的下发形状） */
function signToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    id: user.id, userCode: user.userCode, mobile: user.mobile,
    tokenType: 'temp', iat: now, exp: now + 3600,
  }));
  const sig = b64url(crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

async function call(pathname, { method = 'GET', body, token, query } = {}) {
  let url = `${BASE}${pathname}`;
  if (query) url += `?${new URLSearchParams(query)}`;
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-access-token': token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let json = null;
  try { json = await res.json(); } catch { /* 空响应体 */ }
  return { status: res.status, body: json, data: json?.data };
}

/** 找一棵子树里的节点（深度优先） */
function findNode(nodes, id) {
  for (const n of nodes || []) {
    if (n.id === id) return n;
    const hit = findNode(n.children, id);
    if (hit) return hit;
  }
  return null;
}

const TAG = `WC${Date.now().toString(36)}`;

(async () => {
  // 挑一个真实用户（任意账号即可——本页所有端点都不需要权限码）
  const users = await db(
    "SELECT id, user_code, mobile FROM `user` WHERE enabled='Y' AND mobile IS NOT NULL ORDER BY create_time LIMIT 1",
  );
  if (!users.length) throw new Error('库里没有可用用户');
  const user = { id: users[0].id, userCode: users[0].user_code, mobile: users[0].mobile };
  const token = signToken(user);
  console.log(`用户 ${user.userCode} (${user.id}) / 前缀 ${TAG}\n`);

  const createdCatIds = [];
  let billId = null;

  try {
    /* ---------- 1. tree 契约 ---------- */
    console.log('【1】GET /api/billing-categories/tree —— 结构、排序、归属可见性');
    const tree = (await call('/api/billing-categories/tree', { token })).data;
    if (!Array.isArray(tree)) throw new Error(`tree 不是数组：${JSON.stringify(tree)}`);
    ok(`返回 ${tree.length} 个根节点`);

    const shape = tree[0];
    for (const k of ['id', 'parentId', 'name', 'path', 'sort', 'source', 'userId']) {
      if (!(k in shape)) bad(`节点缺字段 ${k}`, JSON.stringify(shape));
    }
    ok('节点含 id/parentId/name/path/sort/source/userId');
    eq('根节点 parentId 为 null', shape.parentId, null);
    if (tree.some((n) => n.source === 'user' && n.userId !== user.id)) {
      bad('tree 里混进了别人的私有分类');
    } else {
      ok('只含公共分类（或本人私有），无他人私有分类');
    }

    // 后端 findTreeForUser 是 [...userList, ...systemList]；weiapp 依赖「私有在前」
    const firstSystem = tree.findIndex((n) => n.source === 'system');
    const lastUser = tree.map((n) => n.source).lastIndexOf('user');
    if (firstSystem === -1 || lastUser === -1 || lastUser < firstSystem) ok('私有根分类排在公共根分类之前');
    else bad('私有/公共排序不符合 weiapp 预期', `lastUser=${lastUser} firstSystem=${firstSystem}`);

    // children 只在真有子级时下发（weiapp 靠它决定要不要显示二级胶囊行）
    const withEmptyChildren = JSON.stringify(tree).includes('"children":[]');
    eq('没有节点带空 children 数组', withEmptyChildren, false);

    /* ---------- 2. 建私有分类（一级） ---------- */
    console.log('\n【2】POST /create —— 建一级私有分类');
    const rootName = `${TAG}根`;
    const r1 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: rootName },
    });
    eq('返回 201', r1.status, 201);
    eq('source = user', r1.data?.source, 'user');
    eq('userId = 自己', r1.data?.userId, user.id);
    eq('parentId = null', r1.data?.parentId, null);
    createdCatIds.push(r1.data.id);
    const rootId = r1.data.id;

    /* ---------- 3. 建子分类（二级） ---------- */
    console.log('\n【3】POST /create —— 建子分类（二级，weiapp 胶囊行末尾的「＋」）');
    const childName = `${TAG}子`;
    const r2 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: childName, parentId: rootId },
    });
    eq('返回 201', r2.status, 201);
    eq('parentId = 一级 id', r2.data?.parentId, rootId);
    eq(`path 形如 /${rootId}/<id>`, r2.data?.path, `/${rootId}/${r2.data?.id}`);
    const rootPath = r1.data.path;
    eq('子 path = 父 path + /自己', r2.data?.path, `${rootPath}/${r2.data?.id}`);
    createdCatIds.push(r2.data.id);
    const childId = r2.data.id;

    /* ---------- 4. 第三级必须被拒 ---------- */
    console.log('\n【4】POST /create —— 第三级应 400（weiapp 只做两级）');
    const r3 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: `${TAG}孙`, parentId: childId },
    });
    eq('返回 400', r3.status, 400);
    eq('错误信息', r3.body?.message, '最多支持两级分类');

    /* ---------- 5. 同归属同名必须被拒 ---------- */
    console.log('\n【5】POST /create —— 同归属同名应 400');
    const r4 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: rootName },
    });
    eq('返回 400', r4.status, 400);
    eq('错误信息', r4.body?.message, '已存在同名分类');

    /* ---------- 6. 与公共分类同名应放行 ---------- */
    console.log('\n【6】POST /create —— 与公共分类同名应放行（归属不同）');
    const systemRoot = tree.find((n) => n.source === 'system');
    const r5 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: systemRoot.name },
    });
    eq('返回 201（同名不冲突）', r5.status, 201);
    if (r5.data?.id) createdCatIds.push(r5.data.id);

    /* ---------- 7. 私有子分类挂到公共根下 ---------- */
    console.log('\n【7】POST /create —— 私有子分类挂到公共根下（weiapp 二级胶囊行会渲染到公共格里）');
    const r6 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: `${TAG}公下`, parentId: systemRoot.id },
    });
    eq('返回 201', r6.status, 201);
    if (r6.data?.id) createdCatIds.push(r6.data.id);

    /* ---------- 8. tree 里能看到刚建的层级 ---------- */
    console.log('\n【8】GET /tree —— 新建的层级可见且嵌套正确');
    const tree2 = (await call('/api/billing-categories/tree', { token })).data;
    const nodeRoot = findNode(tree2, rootId);
    if (!nodeRoot) bad('tree 里找不到刚建的一级分类');
    else {
      eq('一级 name 正确', nodeRoot.name, rootName);
      const nodeChild = nodeRoot.children?.find((c) => c.id === childId);
      if (!nodeChild) bad('一级下面找不到子分类');
      else eq('子分类 name 正确', nodeChild.name, childName);
    }
    const nodePub = findNode(tree2, r6.data.id);
    eq('公共根下能看到私有子分类', nodePub?.name, `${TAG}公下`);
    eq('它的 source 是 user', nodePub?.source, 'user');

    /* ---------- 9. 用二级分类记一笔 ---------- */
    console.log('\n【9】POST /api/billings/create —— 用二级分类记一笔（weiapp 保存路径）');
    // weiapp 的 save()：没选分类就不带 billingCategoryId；这里模拟「选了二级」
    const bill = await call('/api/billings/create', {
      method: 'POST', token,
      body: {
        value: 12.34, type: 'output', billingTime: Math.floor(Date.now() / 1000),
        platform: '', billingType: '', billingCategoryId: childId,
        billingDesc: `${TAG} weiapp 契约验证`, member: '本人',
      },
    });
    eq('返回 201', bill.status, 201);
    billId = bill.data?.id;

    /* ---------- 10. 查询回读新字段 ---------- */
    console.log('\n【10】POST /api/billings/query —— 回读 billingCategoryId / billingCategoryName');
    const q = await call('/api/billings/query', {
      method: 'POST', token, body: { page: 1, pageSize: 100 },
    });
    const row = q.data?.list?.find((r) => r.id === billId);
    if (!row) bad('查询里找不到刚建的账单');
    else {
      eq('billingCategoryId 回读正确', row.billingCategoryId, childId);
      eq('billingCategoryName = 子分类名', row.billingCategoryName, childName);
      eq('billingTypeName 兼容字段同值', row.billingTypeName, childName);
    }

    /* ---------- 11. 按分类 id 筛选 + 子树展开 ---------- */
    console.log('\n【11】POST /api/billings/query —— 按分类 id 筛选（weiapp 明细页 / 统计页跳转）');
    const byChild = await call('/api/billings/query', {
      method: 'POST', token, body: { page: 1, pageSize: 100, billingCategoryId: [childId] },
    });
    eq('按二级 id 筛得到这条', byChild.data?.list?.some((r) => r.id === billId), true);
    const byRoot = await call('/api/billings/query', {
      method: 'POST', token, body: { page: 1, pageSize: 100, billingCategoryId: [rootId] },
    });
    eq('按一级 id 筛含子分类的账单（子树展开）', byRoot.data?.list?.some((r) => r.id === billId), true);

    /* ---------- 12. 计一笔不选分类的（老账单场景） ---------- */
    console.log('\n【12】POST /create —— 不传 billingCategoryId 应能保存（老账单没有分类）');
    const noCat = await call('/api/billings/create', {
      method: 'POST', token,
      body: {
        value: 1.11, type: 'output', billingTime: Math.floor(Date.now() / 1000),
        platform: '', billingType: '', billingDesc: `${TAG} 无分类`,
      },
    });
    eq('返回 201', noCat.status, 201);
    if (noCat.data?.id) {
      const q2 = await call('/api/billings/query', {
        method: 'POST', token, body: { page: 1, pageSize: 100 },
      });
      const row2 = q2.data?.list?.find((r) => r.id === noCat.data.id);
      eq('billingCategoryId 为 null', row2?.billingCategoryId, null);
      eq('分类名回落到展示兜底（非 null）', typeof row2?.billingCategoryName, 'string');
    }

    /* ---------- 13. 空串 id 必须被拒（weiapp 靠「不带字段」规避它） ---------- */
    console.log('\n【13】POST /create —— billingCategoryId: "" 应 400（所以 weiapp 绝不能传空串）');
    const emptyId = await call('/api/billings/create', {
      method: 'POST', token,
      body: {
        value: 2.22, type: 'output', billingTime: Math.floor(Date.now() / 1000),
        platform: '', billingType: '', billingCategoryId: '',
      },
    });
    eq('返回 400', emptyId.status, 400);
    console.log(`     后端信息：${emptyId.body?.message}`);

    /* ---------- 14. 软删分类后账单仍能解析出名字 ---------- */
    console.log('\n【14】DELETE /:id —— 软删分类，历史账单仍要显示分类名');
    const del = await call(`/api/billing-categories/${childId}`, { method: 'DELETE', token });
    if (del.status !== 200) bad(`删除失败 ${del.status}`, JSON.stringify(del.body));
    else ok('软删成功');
    const q3 = await call('/api/billings/query', {
      method: 'POST', token, body: { page: 1, pageSize: 100 },
    });
    const row3 = q3.data?.list?.find((r) => r.id === billId);
    eq('软删后账单仍在列表里', !!row3, true);
    eq('软删后分类名仍解析得出', row3?.billingCategoryName, childName);
    const tree3 = (await call('/api/billing-categories/tree', { token })).data;
    eq('软删的分类不在 tree 里', findNode(tree3, childId), null);

    /* ---------- 15. 有子分类时不能删父级 ---------- */
    console.log('\n【15】DELETE /:id —— 有子分类的一级分类不能删');
    // 先把子分类建回来
    const r7 = await call('/api/billing-categories/create', {
      method: 'POST', token, body: { name: childName, parentId: rootId },
    });
    eq('同名子分类软删后可重建（owner_key 让位）', r7.status, 201);
    createdCatIds.push(r7.data.id);
    const delRoot = await call(`/api/billing-categories/${rootId}`, { method: 'DELETE', token });
    eq('返回 400', delRoot.status, 400);
    console.log(`     后端信息：${delRoot.body?.message}`);

    /* ---------- 16. 删别人的私有分类应被拒 ---------- */
    console.log('\n【16】PUT/DELETE 他人分类 —— 应 403（归属校验）');
    const otherUser = await db(
      "SELECT id, user_code FROM `user` WHERE enabled='Y' AND id <> ? ORDER BY create_time LIMIT 1",
      [user.id],
    );
    if (!otherUser.length) console.log('  - 库里只有一个用户，跳过');
    else {
      const otherToken = signToken({
        id: otherUser[0].id, userCode: otherUser[0].user_code, mobile: user.mobile,
      });
      const steal = await call(`/api/billing-categories/${rootId}`, { method: 'DELETE', token: otherToken });
      eq('他人删除返回 403', steal.status, 403);
      const stealBill = await call('/api/billings/create', {
        method: 'POST', token: otherToken,
        body: {
          value: 3.33, type: 'output', billingTime: Math.floor(Date.now() / 1000),
          platform: '', billingType: '', billingCategoryId: rootId,
        },
      });
      eq('他人拿我的分类记账返回 400（assertUsable）', stealBill.status, 400);
    }
  } catch (e) {
    fail++;
    console.log(`\n!! 脚本异常：${e.message}\n${e.stack}`);
  } finally {
    /* ---------- 清理 ---------- */
    console.log('\n【清理】');
    if (billId) {
      await db('DELETE FROM `billing` WHERE `id` = ?', [billId]);
      console.log(`  - 删除验证账单 ${billId}`);
    }
    await db("DELETE FROM `billing` WHERE `billingDesc` LIKE ?", [`${TAG}%`]);
    const gone = await db("DELETE FROM `billing_category` WHERE `name` LIKE ?", [`${TAG}%`]);
    console.log(`  - 删除验证分类 ${gone.affectedRows} 条（含软删行）`);
    const left = await db(
      'SELECT COUNT(*) c FROM `billing_category` WHERE `name` LIKE ?', [`${TAG}%`],
    );
    eq('分类清理干净', Number(left[0].c), 0);
  }

  console.log(`\n===== ${pass} 通过 / ${fail} 失败 =====`);
  process.exit(fail > 0 ? 1 : 0);
})();
