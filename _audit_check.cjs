const crypto = require('crypto');
const SECRET = '396DE9111E9FCA7561A44E300E14BB93';
const BASE = 'http://localhost:3000';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const payload = { id: 'annod', userCode: 'admin', mobile: '15018499455', tokenType: 'temp', iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+3600 };
const data = `${b64u({alg:'HS256',typ:'JWT'})}.${b64u(payload)}`;
const token = `${data}.${crypto.createHmac('sha256', SECRET).update(data).digest('base64url')}`;
(async () => {
  const res = await fetch(BASE + '/api/audit/instance/detail/xQ-Cg6bq1HMwVPWO', { headers: { 'x-access-token': token } });
  const j = await res.json();
  const apprs = (j.data?.approvers || []).map(a => ({ userCode: a.userCode, name: a.name, nickname: a.nickname }));
  console.log('approvers:', JSON.stringify(apprs, null, 1));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
