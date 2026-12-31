const fs = require('node:fs');
const cfg = JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
if (cfg.d1_databases.some(db => db.database_id === '00000000-0000-0000-0000-000000000000')) {
  console.error('请先创建自己的 Cloudflare D1 数据库并替换 wrangler.jsonc 中的 database_id。');
  process.exit(1);
}
