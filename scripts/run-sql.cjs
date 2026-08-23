/**
 * 通用 SQL 执行器：将 sql 文件按分号拆分为单条语句依次执行。
 * 用法: node scripts/run-sql.cjs sql/blog-menu.sql
 */
const fs = require('fs');
const mysql = require('mysql');
require('dotenv').config();

const file = process.argv[2];
if (!file) {
  console.error('用法: node scripts/run-sql.cjs <sql-file>');
  process.exit(1);
}

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  multipleStatements: true,
});

const sql = fs.readFileSync(file, 'utf8');

conn.query(sql, (err, results) => {
  if (err) {
    console.error('SQL 执行失败:', err.message);
    process.exitCode = 1;
  } else {
    const arr = Array.isArray(results) ? results : [results];
    arr.forEach((r, i) => {
      if (Array.isArray(r)) {
        console.log(`-- 语句 ${i} 返回 ${r.length} 行:`);
        console.table(r);
      } else if (r && r.affectedRows !== undefined) {
        console.log(`-- 语句 ${i}: affectedRows=${r.affectedRows}`);
      }
    });
  }
  conn.end();
});
