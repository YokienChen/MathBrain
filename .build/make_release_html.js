/* v2.2.4 生成两份打包 HTML：
   main/assets/index.html  = 正式版（剔除调试控制台）
   debug/assets/index.html = 调试版（保留控制台，包名 .debug） */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const srcFile = path.join(root, '数学_升级版.html');
const mainOut = path.join(root, '.build/app/app/src/main/assets/index.html');
const debugOut = path.join(root, '.build/app/app/src/debug/assets/index.html');

function cut(s, start, end) {
  const a = s.indexOf(start), b = s.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error('找不到标记: ' + start + ' / ' + end);
  return s.slice(0, a) + s.slice(b + end.length).replace(/^\r?\n/, '');
}

const full = fs.readFileSync(srcFile, 'utf8');
let release = full;
release = cut(release, '/* DBG_CONSOLE_CSS_START */', '/* DBG_CONSOLE_CSS_END */');
release = cut(release, '/* DBG_CONSOLE_JS_START */', '/* DBG_CONSOLE_JS_END */');
release = cut(release, '<!-- DBG_CONSOLE_HTML_START -->', '<!-- DBG_CONSOLE_HTML_END -->');
if (/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release)) {
  throw new Error('正式版仍残留调试控制台标记');
}

fs.mkdirSync(path.dirname(mainOut), { recursive: true });
fs.mkdirSync(path.dirname(debugOut), { recursive: true });
fs.writeFileSync(mainOut, release, 'utf8');
fs.writeFileSync(debugOut, full, 'utf8');
console.log('正式版 HTML: ' + release.length + ' 字节 -> ' + mainOut);
console.log('调试版 HTML: ' + full.length + ' 字节 -> ' + debugOut);
