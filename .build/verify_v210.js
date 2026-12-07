/* v2.1.0 移动端单行算式 / 欢迎语 / 延迟按钮 / 应用图标验证 */
const fs = require('fs');
const root = 'C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html = fs.readFileSync(root + '数学_升级版.html', 'utf8');
const manifest = fs.readFileSync(root + '.build/app/app/src/main/AndroidManifest.xml', 'utf8');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL:', m); } }

['<!-- MathBrain v3.1.3 -->', 'font-size:16px;-webkit-text-size-adjust:100%',
 'html{font-size:15px;}', 'white-space:nowrap;overflow:hidden;',
 'function fitProblemLine', 'fitProblemLine(problemText,12,currentMode',
 'fitProblemLine(ultProblemEl,10)', 'window.addEventListener(\'resize\',fitAllProblems)',
 '欢迎回来，先热身一下吧，已为你定制合适的难度',
 'id="resultActions"', 'actions.style.visibility=\'hidden\'', '},1000);',
 '.pause-btn{top:40px;left:auto;right:0;width:32px;height:32px;padding:0;font-size:.9rem;}'
].forEach((s, i) => ok(html.includes(s), '源码断言#' + (i + 1) + ':' + s.slice(0, 36)));

ok(manifest.includes('android:icon="@mipmap/ic_launcher"'), 'Manifest 使用 mipmap 图标');
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, size] of Object.entries(sizes)) {
  const p = root + '.build/app/app/src/main/res/mipmap-' + density + '/ic_launcher.png';
  ok(fs.existsSync(p), '图标资源 ' + density);
  if (fs.existsSync(p)) {
    const b = fs.readFileSync(p);
    ok(b.length > 1000, '图标非空 ' + density);
    ok(b.readUInt32BE(16) === size && b.readUInt32BE(20) === size, '图标尺寸 ' + density + '=' + size);
  }
}
ok(fs.existsSync(root + '.build/icons/ic_launcher_clean.png'), '去水印母版图标存在');

console.log('=== v2.1.0 结果 === 通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);
