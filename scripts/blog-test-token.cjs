/**
 * 测试辅助：从 DB 找一个 ADMIN 用户，签发一个 blog 联调用 JWT。
 * 用法：node -r dotenv/config scripts/blog-test-token.cjs
 * 输出：ADMIN_USER / ADMIN_TOKEN / NORMAL_USER / NORMAL_TOKEN
 */
const mysql = require('mysql');
require('dotenv').config();

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
});

const crypto = require('crypto');
const b64 = (o) =>
  Buffer.from(JSON.stringify(o)).toString('base64url');
const sign = (u) => {
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({
    id: u.id,
    userCode: u.userCode,
    mobile: u.mobile,
    tokenType: 'temp',
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    iat: Math.floor(Date.now() / 1000),
  });
  const sig = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${sig}`;
};

const q = (sql) =>
  new Promise((resolve, reject) =>
    conn.query(sql, (err, rows) => (err ? reject(err) : resolve(rows))),
  );

(async () => {
  const admins = await q(`
    SELECT u.id, u.user_code AS userCode FROM user u
    JOIN user_role ur ON ur.user_id = u.id
    JOIN role r ON r.id = ur.role_id
    WHERE r.role_type = 'ADMIN' LIMIT 1
  `);
  const normals = await q(`
    SELECT u.id, u.user_code AS userCode FROM user u
    WHERE NOT EXISTS (
      SELECT 1 FROM user_role ur
      JOIN role r ON r.id = ur.role_id
      WHERE ur.user_id = u.id AND r.role_type = 'ADMIN'
    ) LIMIT 1
  `);
  if (admins[0]) {
    console.log(`ADMIN_USER=${admins[0].id}`);
    console.log(`ADMIN_TOKEN=${sign(admins[0])}`);
  }
  if (normals[0]) {
    console.log(`NORMAL_USER=${normals[0].id}`);
    console.log(`NORMAL_TOKEN=${sign(normals[0])}`);
  }
  conn.end();
})().catch((e) => {
  console.error(e.message);
  conn.end();
  process.exit(1);
});
