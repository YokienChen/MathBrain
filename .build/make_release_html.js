// 兼容旧命令，仍以根目录的独立 HTML 为输入，仅同步 Android 页面。
const fs = require('node:fs');
const path = require('node:path');
const { androidPages } = require('../scripts/android');
const root = path.resolve(__dirname, '..');
const full = fs.readFileSync(path.join(root, '数学_升级版.html'), 'utf8');
for (const [file, content] of Object.entries(androidPages(full))) {
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content);
  console.log(file, Buffer.byteLength(content), 'bytes');
}
