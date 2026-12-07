/* v3.0.2 专项验证：删除圈出的冗余说明 / 克隆体自动触发 0.3% / 货币图标 SVG 统一
   静态结构断言 + 纯函数抽取执行（技能文案） */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL:', m); } }
const html = fs.readFileSync(root + '/数学_升级版.html', 'utf8');
const H = html.replace(/\r/g, '');
const js = H.match(/<script>([\s\S]*?)<\/script>/)[1];
const gradle = fs.readFileSync(root + '/.build/app/app/build.gradle', 'utf8');
const bridge = fs.readFileSync(root + '/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java', 'utf8');
const mcp = fs.readFileSync(root + '/.build/mcp/server.js', 'utf8');

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v3.1.0 -->'), 'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='3.1.0';"), 'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.0',GAME_VERSION==='3.1.0');"), '自检版本断言');
ok(H.includes('>v3.1.0</span>'), '调试台标题版本');
ok(/versionCode\s+65/.test(gradle), 'Gradle versionCode 65');
ok(/versionName\s+"3\.1\.0"/.test(gradle), 'Gradle versionName 3.1.0');
ok(bridge.includes('return "3.1.0";'), 'MainActivity 版本');
ok(mcp.includes("version: '3.1.0'"), 'MCP 版本');

/* ---------------- 2. 圈出文本已删除 ---------------- */
const removed = [
  '秘境按 1000 点基础生命提升；终极挑战按基础生命提升。',
  '只作用于终极挑战，直接抵扣每秒掉血，最低到 0。',
  '触发后血量保持 0、勇士与猫咪发光；期间答对可回血复活',
  '只挡第一刀，按百分比减伤；等级越高挡得越多，最高 100%。',
  '共 30 次',
  '3 秒共 ',
  '技能改为永久保留，最多同时生效 ',
  '（按剩余分钟上取整）',
];
removed.forEach(t => ok(!H.includes(t), '已删除圈出文本: ' + t.slice(0, 22)));
ok((H.match(/detail:''/g) || []).length === 4, '四条 detail 置空');
ok(H.includes('带此技能时关卡星级分数线会按实际所需炸弹数重新计算。'), '集束炸弹星级线说明未被圈、保留');
ok(H.includes('炸弹命中后，3 秒内每 0.1 秒造成一次弹片伤害；多颗炸弹的弹片伤害可以叠加。带此技能时'), '集束炸弹 detail 保留有效说明');
ok(H.includes("if(d.detail) lines.push(d.detail);"), '空 detail 不再产生空行');

/* ---------------- 3. 克隆体 0.3% ---------------- */
ok(H.includes('本体血量低于 0.3% 且尚未使用时自动触发。'), '克隆体文案 0.3%');
ok(!H.includes('本体血量低于 30%'), '旧 30% 文案已移除');
ok(H.includes('s.hp<=s.maxLife*0.003'), '自动触发阈值 0.003（0.3%）');
ok(!H.includes('s.hp<=s.maxLife*0.3'), '旧阈值 0.3 已移除');
const body = (js.match(/function skillEffectText\(id,level\)\{[\s\S]*?\n\}/) || [''])[0];
ok(!!body, 'skillEffectText 存在');
ok(body.includes("if(id==='clone') return '克隆体存活 '+fmtClock(cloneDur(L));"), '克隆体文案不再重复秒数');
ok(body.includes("if(id==='cluster') return '弹片每 0.1 秒 '+clusterShard(L).toFixed(2)+' 点';"), '集束炸弹文案不再显示 3 秒总量');
const ctx = { fmtClock: () => 'X', cloneDur: () => 180, clusterShard: () => 2.39 };
vm.createContext(ctx);
vm.runInContext(body, ctx);
ok(String(ctx.skillEffectText('clone', 30)) === '克隆体存活 X', '克隆体文案输出无括号秒数');
ok(String(ctx.skillEffectText('cluster', 30)) === '弹片每 0.1 秒 2.39 点', '集束炸弹文案输出无 3 秒总量');

/* ---------------- 4. 货币图标统一 ---------------- */
ok(H.includes('<symbol id="coinIcon" viewBox="0 0 24 24">'), '新增 coinIcon SVG symbol');
ok(H.includes('<symbol id="crystalIcon" viewBox="0 0 24 24">'), 'crystalIcon SVG symbol 保留');
ok(H.includes('<linearGradient id="coinGrad"'), '金币渐变定义');
ok(H.includes('<use href="#coinIcon"/>'), 'coinIcon use 引用');
ok(H.includes('<use href="#crystalIcon"/>'), 'crystalIcon use 引用');
ok(H.includes('const ICO_COIN='), 'ICO_COIN 常量');
ok(H.includes('const ICO_CRYSTAL='), 'ICO_CRYSTAL 常量');
ok(H.includes('<span class="coin-icon">🐈</span>') === false, '顶部栏金币不再是猫脸');
ok(H.includes('🪙') === false, '全项目不再使用 🪙 emoji');
ok(H.includes('💎') === false, '全项目不再使用 💎 emoji');
ok(H.includes("if(it.kind==='coin') return ICO_COIN;"), '礼物金币图标走 SVG');
ok(H.includes("+c.crystal+' '+ICO_CRYSTAL"), '技能升级水晶走 SVG');
ok(H.includes("giftInstantCost(g)+ICO_COIN"), '礼盒快速解锁金币走 SVG');
ok(H.includes("petEl.upgrade.innerHTML='升级宠物'+cost"), '升级宠物按钮走 SVG');
ok(H.includes("document.getElementById('ultResultReward').innerHTML=ICO_COIN"), '终极结算走 SVG');
ok(H.includes("c.innerHTML='持有：'+ICO_COIN"), '调试台持有显示走 SVG');
ok(H.includes('<option value="coins">金币</option>'), '下拉框 option 用纯文字（SVG 在 option 不渲染）');

/* ---------------- 5. toast/modal 支持 HTML 图标 ---------------- */
ok(H.includes('petEl.msg.innerHTML=text;'), 'petMsg 支持 HTML');
ok(H.includes("t.innerHTML=msg; t.style.display='block';"), 'ultToast 支持 HTML');
ok(H.includes("document.getElementById('ultModalMsg').innerHTML=msg;"), '弹窗正文支持 HTML');
ok(H.includes('el.innerHTML=b.label;'), '弹窗按钮支持 HTML');

/* ---------------- 6. 非货币 emoji 保留 ---------------- */
ok(H.includes('<div class="cat-buddy" id="catBuddy" title="你的猫咪伙伴">🐈</div>'), '猫本体 emoji 保留');
ok(H.includes('钥匙 🗝️ \'+v7.keys'), '钥匙 emoji 保留');
ok(H.includes('🪙 本局金币') === false, '结算金币已改 SVG');
ok(H.includes('class="coin-icon"><use href="#coinIcon"/></svg> 本局金币'), '结算金币 SVG 已插入');

console.log('v3.1.0 验证：通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
