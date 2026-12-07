/* v3.1.5 专项验证：终极挑战 🔥 题答错提示（大了/小了）不再顶动虚拟键盘
   根因：① .ult-input 原为 min-height:26px，提示态 min-height:34px；
        ② 全局 .hint{margin-top:14px} 也作用到输入框；
        ③ 提示文字换行后内容更高，把 .ult-lower 整体撑高，键盘被推下 22px 再弹回。
   修法：输入区固定 34px 高度 + flex 居中 + overflow:hidden，提示态 margin 归零、宽度占满单行。 */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('FAIL:', m); } }
const html = fs.readFileSync(root + '/数学_升级版.html', 'utf8');
const H = html.replace(/\r/g, '');
const gradle = fs.readFileSync(root + '/.build/app/app/build.gradle', 'utf8');
const bridge = fs.readFileSync(root + '/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java', 'utf8');
const mcp = fs.readFileSync(root + '/.build/mcp/server.js', 'utf8');
const release = fs.readFileSync(root + '/.build/app/app/src/main/assets/index.html', 'utf8');
const debug = fs.readFileSync(root + '/.build/app/app/src/debug/assets/index.html', 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* 取出指定选择器的第一条声明块（CSS 体内） */
function declBlock(src, sel) {
  const re = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}');
  const m = re.exec(src);
  return m ? m[1] : '';
}

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v3.1.5 -->'), 'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='3.1.5';"), 'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.5',GAME_VERSION==='3.1.5');"), '自检版本断言');
ok(H.includes('>v3.1.5</span>'), '调试台标题版本');
ok(/versionCode\s+70/.test(gradle), 'Gradle versionCode 70');
ok(/versionName\s+"3\.1\.5"/.test(gradle), 'Gradle versionName 3.1.5');
ok(bridge.includes('return "3.1.5";'), 'MainActivity 版本');
ok(mcp.includes("version: '3.1.5'"), 'MCP 版本');
ok(release.includes("const GAME_VERSION='3.1.5';"), '正式资源已同步');
ok(debug.includes("const GAME_VERSION='3.1.5';"), '调试资源已同步');

/* ---------------- 2. 输入区固定高度 ---------------- */
const base = declBlock(H, '.ult-input');
const hint = declBlock(H, '.ult-input.hint');
ok(base.length > 0, '基础 .ult-input 规则存在');
ok(hint.length > 0, '提示态 .ult-input.hint 规则存在');
ok(/height:34px/.test(base), '输入区固定高度 34px');
ok(!/min-height/.test(base), '不再用 min-height 撑高度（避免提示态变高）');
ok(/display:flex/.test(base), '输入区改为 flex 居中');
ok(/align-items:center/.test(base) && /justify-content:center/.test(base), '数字与提示都垂直居中');
ok(/overflow:hidden/.test(base), '内容超长时裁切而不撑高');
ok(/white-space:nowrap/.test(base), '常态数字单行显示');
ok(/width:100%/.test(base), '输入区占满整行，提示不折行');

/* ---------------- 3. 提示态不再改变布局 ---------------- */
ok(/margin:0/.test(hint), '提示态 margin 归零，抵消全局 .hint');
ok(!/min-height/.test(hint), '提示态不再声明 min-height');
ok(/overflow:hidden/.test(hint), '提示态内容溢出也不撑高');
ok(/white-space:normal/.test(hint), '提示允许换行（极端窄屏兜底）');
ok(/font-size:\.78rem/.test(hint), '提示字号 .78rem');
ok(/line-height:1\.15/.test(hint), '提示行高 1.15');

/* 全局 .hint 仍是 margin-top:14px —— 说明为什么必须抵消 */
ok(/^\.hint\{color:#888;font-size:\.8rem;margin-top:14px;\}/m.test(H), '全局 .hint 的 margin-top 仍存在（需被抵消）');
ok(/^\.ult-input\.hint\{/m.test(H), '提示规则用双类选择器（特异性 0-2-0），高于 .hint 的 0-1-0 才能覆盖 margin');

/* 两行提示不超出固定高度：0.78rem*16*1.15*2 ≈ 28.7px < 34px */
const lineH = parseFloat((/.78rem/.test(hint) ? 0.78 : 0.8)) * 16 * parseFloat((/line-height:([\d.]+)/.exec(hint) || [0, 1.3])[1]);
ok(lineH * 2 <= 34, '两行提示总高 ' + lineH.toFixed(1) + 'px 不超过固定高度 34px');

/* ---------------- 4. 窄屏不破坏固定高度 ---------------- */
const mq600 = (() => {
  const blocks = [...H.matchAll(/@media\(max-width:600px\)\{([\s\S]*?)\n\}/g)].map(m => m[1]);
  return blocks.find(b => /\.ult-input\{/.test(b)) || '';
})();
ok(mq600.length > 0, '存在含 .ult-input 的 ≤600px 媒体查询');
const mqInput = (() => { const m = /\.ult-input\{([^}]*)\}/.exec(mq600); return m ? m[1] : ''; })();
ok(mqInput.length > 0, '窄屏仍为 .ult-input 设置字号');
ok(!/height/.test(mqInput), '窄屏只调字号，不改高度');

/* ---------------- 5. 提示逻辑保持不变 ---------------- */
ok(js.includes("const hint=u>BigInt(q.ans)?'上一个答案比正确答案大了':'上一个答案比正确答案小了';"), '大/小判断文案不变');
ok(js.includes("ultInputEl.textContent=hint;"), '写入提示文本');
ok(js.includes("ultInputEl.classList.add('hint');"), '添加 hint 类');
ok(js.includes("ultInputEl.classList.remove('hint'); ultInputEl.textContent=s.input||' ';"), '2 秒后恢复输入显示');
ok(js.includes("if(ultState===s&&s.q===q&&ultInputEl.classList.contains('hint'))"), '仅在仍是同一题时清除提示');
ok(js.includes("if(!ultInputEl.classList.contains('hint')) ultInputEl.textContent=s.input||' ';"), '渲染时不覆盖提示');

/* ---------------- 6. 无其它规则再次改动输入区高度 ---------------- */
const allInputRules = [...H.matchAll(/\.ult-input[^{]*\{[^}]*\}/g)].map(m => m[0]);
ok(allInputRules.length >= 2 && allInputRules.length <= 4, '输入区规则数量正常（' + allInputRules.length + ' 条）');
ok(!allInputRules.some(r => /min-height/.test(r)), '所有输入区规则都不含 min-height');
const heightRules = allInputRules.filter(r => /(^|[;{\s])height:/.test(r.replace(/min-height/g, '')));
ok(heightRules.length === 1 && /height:34px/.test(heightRules[0]), '仅一条规则设置高度且为 34px');

console.log('v3.1.5 验证：通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
