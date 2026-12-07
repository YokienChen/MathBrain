/* v3.0.0 起的技能体系 / 礼物系统 / 集束炸弹 / 克隆体 / 设置专项验证（版本断言随版本同步）
   静态断言 + 纯函数抽取执行（数值曲线、花费表、概率边界、星级线重算） */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('FAIL:', m); } }
function close(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9); }
const html = fs.readFileSync(root + '/数学_升级版.html', 'utf8');
const H = html.replace(/\r/g, '');
const gradle = fs.readFileSync(root + '/.build/app/app/build.gradle', 'utf8');
const bridge = fs.readFileSync(root + '/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java', 'utf8');
const mcp = fs.readFileSync(root + '/.build/mcp/server.js', 'utf8');
const release = fs.readFileSync(root + '/.build/app/app/src/main/assets/index.html', 'utf8');
const debug = fs.readFileSync(root + '/.build/app/app/src/debug/assets/index.html', 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v3.1.4 -->'), 'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='3.1.4';"), 'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"), '自检版本断言');
ok(H.includes('>v3.1.4</span>'), '调试台标题版本');
ok(/versionCode\s+69/.test(gradle), 'Gradle versionCode 63');
ok(/versionName\s+"3\.1\.4"/.test(gradle), 'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.4";'), 'MainActivity 版本');
ok(mcp.includes("version: '3.1.4'"), 'MCP 版本');

/* ---------------- 2. 赛季体系彻底废除 ---------------- */
['const SEASON_KEY=', 'const SEASONS=[', 'function seasonLoad(', 'function seasonSave(',
 'function seasonCost(', 'function seasonAt(', 'function seasonIdAt(',
 'id="seasonCard"', 'id="seasonUpgradeBtn"', 'id="dbgSeason"', 'dbgSetSeason', 'dbgSetLevels',
 'SEASON_SKILLS'].forEach(s => ok(!H.includes(s), '赛季残留已清除: ' + s));
ok(H.includes('function applyDailyDecay(v7,now){ return v7; }'), '旧的每日衰减已降级为空操作');
ok(H.includes("mathbrain_season_v1"), '旧赛季存档仅用于一次性迁移读取');
ok(H.includes('function readOldSeasonLevels('), '旧赛季等级迁移函数存在');

/* ---------------- 3. 技能定义（8 个 / 稀有 + 史诗） ---------------- */
const defsBlock = js.match(/const SKILL_DEFS=\[[\s\S]*?\r?\n\];/);
ok(!!defsBlock, 'SKILL_DEFS 表存在');
const ctx0 = {}; vm.createContext(ctx0);
let DEFS = [];
if (defsBlock) { vm.runInContext(defsBlock[0].replace('const SKILL_DEFS=', 'globalThis.SKILL_DEFS='), ctx0); DEFS = ctx0.SKILL_DEFS || []; }
ok(DEFS.length === 8, '技能总数 8（实为 ' + DEFS.length + '）');
const ids = DEFS.map(d => d.id);
ok(ids.join(',') === 'spring,summer,autumn,winter,steadfast,shield,cluster,clone', '技能 id 顺序/集合正确');
ok(DEFS.filter(d => d.rarity === 'rare').length === 6, '稀有技能 6 个');
ok(DEFS.filter(d => d.rarity === 'epic').length === 2, '史诗技能 2 个');
ok(DEFS[0].modes.join(',') === 'secret,ult', '强身健体：秘境 + 终极都生效');
ok(DEFS[4].modes.join(',') === 'secret' && DEFS[5].modes.join(',') === 'secret', '不屈意志/硬核护盾只在秘境');
ok(DEFS[6].modes.join(',') === 'secret' && DEFS[7].modes.join(',') === 'ult', '集束炸弹秘境 / 克隆体终极');
ok(DEFS[6].desc.includes('勇士升级了他的炸弹') && DEFS[6].desc.includes('持续伤害'), '集束炸弹介绍语');
ok(js.includes("id:'cluster'") && js.includes("icon:'💥'") && js.includes("id:'clone'") && js.includes("icon:'🪞'"), '集束炸弹🪞💥 图标');
ok(!/season:\{|seasonSkill|skillSeason/.test(js), '技能不带赛季字段');

/* ---------------- 4. 生效槽位规则 ---------------- */
ok(H.includes('function skillSlots(){ const L=loadV7().petLevel; return L>=30?3:(L>=15?2:1); }'), '槽位 1/2/3 按猫等级');
ok(H.includes('function activeSkillIds('), 'activeSkillIds 存在');
ok(/function activeSkillIds\(mode\)\{[\s\S]{0,400}skillSlots\(\)/.test(js), 'activeSkillIds 用槽位上限截断');
ok(H.includes('function hasSkill(mode,id)'), 'hasSkill 兼容旧调用');
ok(DEFS.every(d => d.passive === undefined || typeof d.passive === 'boolean'), '技能 passive 标注合法');

/* ---------------- 5. 纯函数抽取 ---------------- */
function extractFn(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{');
  const m = re.exec(src); if (!m) return null;
  let i = m.index + m[0].length - 1, depth = 0;
  for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}') { depth--; if (depth === 0) { i++; break; } } }
  return src.slice(m.index, i);
}
let v7stub = { petLevel: 1, skills: {}, cards: {}, uni: 0, skillOn: [], gifts: [], qa: 0, coins: 0 };
const sandbox = {
  Math, Number, JSON, console, Object, Array, String, Date,
  loadV7: () => v7stub,
  saveV7: () => {},
  renderGiftPane: () => {},
  SKILL_DEFS: DEFS,
  GIFT_MAX: 3,
  GIFT_UNLOCK_MS: 12 * 60 * 60 * 1000,
  GIFT_QA_STEP: 30,
};
vm.createContext(sandbox);
const FNS = ['steadfastDur', 'fmtSec', 'shieldPct', 'clusterShard', 'clusterTotal', 'cloneDur',
  'fmtClock', 'fmtHMS', 'skillCardCost', 'skillUpCost', 'giftBonus', 'giftPickTier', 'giftItems',
  'giftInstantCost', 'giftRemainMs', 'skillSlots', 'getRandomInt'];
let srcAll = '';
for (const fn of FNS) { const f = extractFn(js, fn); ok(!!f, '函数存在: ' + fn); if (f) srcAll += f + '\n'; }
vm.runInContext(srcAll, sandbox);
const S = sandbox;

/* 不屈意志：（1 级 2.5s，每级 +0.4 至 30 级 14.1s；之后每级 +0.1 到 20s；再每级 +0.03） */
ok(close(S.steadfastDur(1), 2.5), '不屈 Lv1 = 2.5s');
ok(close(S.steadfastDur(2), 2.9), '不屈 Lv2 = 2.9s');
ok(close(S.steadfastDur(4), 3.7), '不屈 Lv4 = 3.7s');
ok(close(S.steadfastDur(15), 8.1), '不屈 Lv15 = 8.1s');
ok(close(S.steadfastDur(29), 13.7), '不屈 Lv29 = 13.7s');
ok(close(S.steadfastDur(30), 14.1), '不屈 Lv30 = 14.1s');
ok(close(S.steadfastDur(31), 14.2), '不屈 Lv31 = 14.2s');
ok(close(S.steadfastDur(89), 20), '不屈 Lv89 = 20.0s');
ok(close(S.steadfastDur(90), 20.03), '不屈 Lv90 = 20.03s（20 秒后每级 +0.03）');
ok(close(S.steadfastDur(120), 20.93), '不屈 Lv120 = 20.93s');
ok(S.fmtSec(20.03) === '20.03' && S.fmtSec(2.5) === '2.5', '秒数展示：>20 两位小数');
ok(/function steadfastDur\(level\)\{[\s\S]{0,260}2\.5\+0\.4\*\(L-1\)/.test(js), '不屈前段公式 +0.4/级');
ok(/function steadfastDur\(level\)\{[\s\S]{0,260}\+0\.03\*\(L-89\)/.test(js), '不屈 20 秒后 +0.03/级');

/* 硬核护盾：只挡第一刀，按百分比升级 */
ok(close(S.shieldPct(1), 65), '护盾 Lv1 = 65.0%');
ok(close(S.shieldPct(16), 80), '护盾 Lv16 = 80.0%');
ok(close(S.shieldPct(17), 80.6), '护盾 Lv17 = 80.6%');
ok(close(S.shieldPct(23), 84.2), '护盾 Lv23 = 84.2%');
ok(close(S.shieldPct(30), 88.4), '护盾 Lv30 = 88.4%');
ok(close(S.shieldPct(31), 88.8), '护盾 Lv31 = 88.8%');
ok(close(S.shieldPct(40), 92.4), '护盾 Lv40 = 92.4%');
ok(close(S.shieldPct(80), 96.4), '护盾 Lv80 = 96.4%');
ok(close(S.shieldPct(116), 100), '护盾 Lv116 封顶 100%');
ok(close(S.shieldPct(200), 100), '护盾永不超 100%');
ok(H.includes('function triggerShield(') || H.includes('shieldReady'), '护盾只在第一刀触发');
ok(/shieldUsed|s\.shieldReady=false/.test(js), '护盾触发后即消耗（只挡一刀）');

/* 集束炸弹：3 秒 / 每 0.1 秒一跳 = 30 跳 */
ok(close(S.clusterShard(1), 1.23), '弹片 Lv1 = 1.23');
ok(close(S.clusterShard(2), 1.27), '弹片 Lv2 = 1.27');
ok(close(S.clusterShard(30), 2.39), '弹片 Lv30 = 2.39');
ok(close(S.clusterShard(31), 2.39), '弹片 Lv31 = 2.39（每两级 +0.01）');
ok(close(S.clusterShard(32), 2.4), '弹片 Lv32 = 2.40');
ok(close(S.clusterShard(33), 2.4), '弹片 Lv33 = 2.40');
ok(close(S.clusterShard(100), 2.74), '弹片 Lv100 = 2.74');
ok(close(S.clusterTotal(1), 36.9), '总弹片伤害 Lv1 = 36.9（30 跳）');
ok(H.includes('clusterStacks') && H.includes('n:30'), '炸弹命中后挂 30 跳弹片');
ok(H.includes('shard:clusterShard('), '弹片伤害按技能等级');

/* 克隆体：1 级 0:35，+5s/级至 30 级 3:00；31-90 每级 +1s 至 4:00；之后每两级 +1s */
ok(close(S.cloneDur(1), 35), '克隆体 Lv1 = 35s');
ok(close(S.cloneDur(2), 40), '克隆体 Lv2 = 40s');
ok(close(S.cloneDur(30), 180), '克隆体 Lv30 = 180s');
ok(close(S.cloneDur(31), 181), '克隆体 Lv31 = 181s');
ok(close(S.cloneDur(90), 240), '克隆体 Lv90 = 240s');
ok(close(S.cloneDur(92), 241), '克隆体 Lv92 = 241s');
ok(close(S.cloneDur(100), 245), '克隆体 Lv100 = 245s');
ok(S.fmtClock(35) === '0:35' && S.fmtClock(180) === '3:00', '倒计时 mm:ss 展示');

/* 技能升级花费：金币 + 水晶 + 卡 */
ok(close(S.skillUpCost(1).gold, 20) && close(S.skillUpCost(5).gold, 100), '金币 1-5 级 20/级');
ok(close(S.skillUpCost(6).gold, 130) && close(S.skillUpCost(10).gold, 250), '金币 6-10 级 30/级-50');
ok(close(S.skillUpCost(11).gold, 300) && close(S.skillUpCost(30).gold, 1250), '金币 11+ 级 50/级-250');
ok(S.skillUpCost(19).crystal === 0 && S.skillUpCost(20).crystal === 1, '20 级起每 20 级 1 水晶');
ok(S.skillUpCost(40).crystal === 2 && S.skillUpCost(60).crystal === 3, '水晶 = floor(L/20)');
const CC = { 1: 1, 6: 1, 7: 2, 10: 2, 11: 3, 13: 3, 14: 4, 15: 4, 16: 5, 17: 6, 18: 7, 19: 8, 20: 10, 29: 10, 30: 20, 39: 20, 40: 30, 49: 30, 50: 45, 59: 45, 60: 60, 69: 60, 70: 80, 79: 80, 80: 100, 89: 100, 90: 130, 99: 130, 100: 180, 109: 180, 110: 240, 119: 240, 120: 300, 260: 300 };
let ccBad = [];
for (const k in CC) { if (S.skillCardCost(Number(k)) !== CC[k]) ccBad.push(k + '→' + S.skillCardCost(Number(k)) + '(期望' + CC[k] + ')'); }
ok(ccBad.length === 0, '卡牌花费表 32 个锚点全对' + (ccBad.length ? '：' + ccBad.join(',') : ''));
ok(H.includes('const SKILL_UNLOCK_CARDS=5;'), '解锁需 5 张卡');
ok(H.includes('万能卡不能用于解锁') && !/function skillUnlock\(id\)\{[\s\S]{0,400}v7\.uni/.test(js), '解锁不得使用万能卡（不扣万能卡）');

/* ---------------- 6. 礼物系统 ---------------- */
ok(H.includes('const GIFT_MAX=3;'), '槽位上限 3');
ok(H.includes('const GIFT_QA_STEP=30;'), '每 30 题一个礼盒');
ok(H.includes('const GIFT_UNLOCK_MS=12*60*60*1000;'), '解锁 12 小时');
ok(H.includes("t.textContent='🎁+1'") || H.includes("textContent='🎁+1'"), '临界点提示 🎁+1（纯 emoji）');
ok(H.includes('function giftToast(') && H.includes("t.className='gift-toast'"), '全屏 🎁+1 提示');
ok(H.includes('function giftAddBox(') && H.includes('>=GIFT_MAX) return false'), '满 3 个不再获取');
ok(H.includes('if(v7.qa%GIFT_QA_STEP===0'), '按累计题数触发（任意模式任意难度）');
ok(H.includes('function countQuestion('), 'countQuestion 存在');
ok(H.includes('s.locked=true;\n      countQuestion();') || /locked=true;[\s\S]{0,80}countQuestion\(\);/.test(js), '秘境/终极提交后计题');
ok(/function checkAnswer\(\)\{[\s\S]{0,2600}countQuestion\(\);/.test(js), '主模式答对计入题数');
ok(S.giftBonus() === 0, '加成：1-10 级 0%');
v7stub.petLevel = 11; ok(S.giftBonus() === 3, '加成：11 级 3%');
v7stub.petLevel = 30; ok(S.giftBonus() === 60, '加成：30 级 60%');
v7stub.petLevel = 31; ok(S.giftBonus() === 62, '加成：31 级 62%（之后每级 +2%）');
v7stub.petLevel = 64; ok(S.giftBonus() === 128, '加成：64 级 128%');
v7stub.petLevel = 100; ok(S.giftBonus() === 200, '加成：100 级 200%');
ok(S.giftPickTier(7, 7) === 7, '三档退化时取单值');
/* 64 级物品区间：金币 68-137 / 稀有 7-9 / 史诗 5-7 / 万能 5（逐档用固定随机数打靶） */
v7stub.petLevel = 64;
function rollWith(k, n){
  const M=Object.create(Math); M.random=()=>k; sandbox.Math=M;
  const r=[]; for(let i=0;i<n;i++) r.push(S.giftItems()[0]);
  sandbox.Math=Math; return r;
}
const coinRoll=rollWith(0.05,1)[0];
ok(coinRoll.kind==='coin'&&coinRoll.n>=68&&coinRoll.n<=137,'64 级金币区间 68-137（实为 '+coinRoll.n+'）');
const rareRoll=rollWith(0.5,1)[0];
ok(rareRoll.kind==='rare'&&rareRoll.n>=7&&rareRoll.n<=9,'64 级稀有卡区间 7-9（实为 '+rareRoll.n+'）');
const epicRoll=rollWith(0.80,1)[0];
ok(epicRoll.kind==='epic'&&epicRoll.n>=5&&epicRoll.n<=7,'64 级史诗卡区间 5-7（实为 '+epicRoll.n+'）');
const uniRoll=rollWith(0.95,1)[0];
ok(uniRoll.kind==='uni'&&uniRoll.n===5,'64 级万能卡 5 张（实为 '+uniRoll.n+'）');
ok(S.giftItems().length===8,'每个礼盒 8 件物品');
/* 概率分布 */
sandbox.Math = Math;
const cnt = { coin: 0, rare: 0, epic: 0, uni: 0 };
const N = 4000;
for (let i = 0; i < N; i++) { const it = S.giftItems()[0]; cnt[it.kind]++; }
ok(close(cnt.coin / N, 0.40, 0.04), '金币概率 ≈40%（' + (cnt.coin / N * 100).toFixed(1) + '%）');
ok(close(cnt.rare / N, 0.30, 0.04), '稀有卡概率 ≈30%（' + (cnt.rare / N * 100).toFixed(1) + '%）');
ok(close(cnt.epic / N, 0.20, 0.04), '史诗卡概率 ≈20%（' + (cnt.epic / N * 100).toFixed(1) + '%）');
ok(close(cnt.uni / N, 0.10, 0.03), '万能卡概率 ≈10%（' + (cnt.uni / N * 100).toFixed(1) + '%）');
/* 立即解锁：剩余分钟上取整 */
v7stub.gifts = [{ st: 'unlock', t: Date.now() - (12 * 3600 * 1000 - 720 * 60 * 1000) }];
ok(close(S.giftInstantCost(v7stub.gifts[0]), 720), '剩余 12 小时 → 720 金币');
v7stub.gifts = [{ st: 'unlock', t: Date.now() - (12 * 3600 * 1000 - 61000) }];
ok(S.giftInstantCost(v7stub.gifts[0]) === 2, '剩余 61 秒 → 2 金币（上取整）');
v7stub.gifts = [{ st: 'unlock', t: Date.now() }];
ok(S.giftInstantCost(v7stub.gifts[0]) === 720, '刚点击解锁 → 720 金币');
ok(H.includes('同时只能解锁一个礼盒'), '同时只能解锁一个');
ok(H.includes('function giftStartUnlock(') && H.includes('function giftInstantUnlock('), '解锁 / 立即解锁方法');
ok(H.includes("g.st==='ready'") || H.includes("'ready'"), '解锁完成态 ready');
ok(H.includes('giftRemainMs') && /fmtHMS\(/.test(js), '显示剩余 xx:xx:xx');
/* 开箱流程 */
ok(H.includes('v7.gifts.splice(i,1); saveV7(v7);'), '点击打开后礼盒立即从槽移除');
ok(H.includes('function giftGrant(items)'), '物品先落袋');
ok(H.includes('function openGiftBox(') && H.includes('function showGiftCard(') && H.includes('function showGiftSummary('), '开箱三段式');
ok(H.includes("id=\"giftOpen\"") && H.includes("id=\"goBox\"") && H.includes("id=\"goLight\"") && H.includes("id=\"goCard\"") && H.includes("id=\"goSummary\""), '开箱 DOM 完整');
ok(H.includes('.go-box.fade{') && H.includes('.go-card.show{animation:goCard'), '动画：礼盒淡出 + 卡片冒出');
ok(H.includes("go-sum-title") || H.includes('您获得了：'), '结算页「您获得了：」');
ok(H.includes('class="go-sum-row"') || H.includes("'<div class=\"go-sum-row\">'"), '清单逐行展示 8 件物品');

/* ---------------- 7. 宠物页 / 技能页 UI ---------------- */
['petTabGift', 'petTabSkill', 'giftSlots', 'skillList', 'giftPane', 'skillPane'].forEach(id => ok(H.includes('id="' + id + '"'), 'DOM#' + id));
ok(H.includes('🎁 礼物') && H.includes('📜 技能'), '礼物/技能分页文案');
ok(H.includes('function renderGiftPane(') && H.includes('function renderSkillPane('), '两页渲染函数');
ok(H.includes('function showSkillInfo('), '技能 i 详情');
ok(H.includes('data-toggle=') && H.includes('data-unlock='), '生效开关 / 解锁按钮');
ok(H.includes('effects（i)') || H.includes('skillEffectText('), '详情含数值介绍');
ok(H.includes('skillModeText('), '详情含生效模式');

/* ---------------- 8. 秘境改动 ---------------- */
ok(H.includes('function secretBombDamage(){') && H.includes('return 500+clusterShard(skLv(\'cluster\'))*30'), '炸弹伤害含弹片总量');
ok(H.includes('const need=Math.ceil(enemyHP/secretBombDamage());'), '星级线按实际所需炸弹数重算');
sandbox.secretBonuses = () => ({ hp: 3900, dmg: 0 });
sandbox.activeSkillIds = () => ['cluster'];
sandbox.skLv = () => 30;
const fnSS = extractFn(js, 'secretStarLines'); const fnBD = extractFn(js, 'secretBombDamage');
ok(!!fnSS && !!fnBD, '秘境星级线函数可抽取');
if (fnSS && fnBD) {
  vm.runInContext(fnBD + '\n' + fnSS, sandbox);
  const L61 = S.secretStarLines(61);
  ok(L61.enemyHP === 40000, '第 61 关敌人血量 40000');
  ok(L61.need === 70, '带 30 级集束炸弹只需 70 个炸弹（实为 ' + L61.need + '）');
  ok(L61.maxScore === 8750, '第 61 关三星线 8750（实为 ' + L61.maxScore + '）');
}
ok(H.includes('const maxHP=Math.round(1000*(act.indexOf(\'spring\')>=0?(1+springHpPct(sklv.spring)/100):1));'), '强身健体抬升秘境血量上限');
ok(H.includes('playerHP:maxHP,maxHP:maxHP'), '秘境记录 maxHP 用于回血上限');
ok(H.includes('s.maxHP||1000'), '守卫血量边界按 maxHP');
ok(H.includes('function hideOpTip(') && /function secretExit\(\)\{[\s\S]{0,80}hideOpTip\(\);/.test(js), '秘境退出不再冒出「做完这题再休息」');

/* ---------------- 9. 终极挑战 / 克隆体 ---------------- */
['ultCloneBtn', 'ultCloneCount', 'ultCloneFighter', 'ultCloneTimer', 'ultCloneSvg'].forEach(id => ok(H.includes('id="' + id + '"'), 'DOM#' + id));
ok(H.includes('function ultUseClone(auto){'), '克隆体主动技能');
ok(H.includes("ultHas(s,'clone')&&!s.cloneUsed&&!s.heroDead&&s.hp>0&&s.hp<=s.maxLife*0.003"), '血量 ≤0.3% 自动使用');
ok(H.includes('血量低于 0.3% 且尚未使用时自动触发'), '自动触发文案 0.3% 与逻辑一致');
ok(H.includes('return (s&&s.cloneAlive&&!s.heroDead&&s.hp>0)?2:1;'), '两人在场速率 ×2');
ok(H.includes('*ultCloneBoost(s)'), '蓝条 / 黄条都乘克隆倍率');
ok(H.includes('const show=!!(s.cloneAlive||(s.cloneUsed&&!s.heroDead&&s.cloneLeft>0));'), '克隆体存活判定');
ok(H.includes('heroDead'), '本体倒下但克隆体在时不结束');
ok(H.includes('function layoutClone('), '克隆体尺寸/位置按勇士对齐');
ok(!H.includes('!s.cloneUsed||s.cloneAlive&&'), '克隆体无血量（不受伤害）');
ok(H.includes('cloneAlive') && !H.includes('cloneHP'), '克隆体只有时间没有血量');

/* ---------------- 10. 设置与体验优化 ---------------- */
ok(H.includes('id="setFontScale" min="45" max="175"'), '字体大小 0.45~1.75');
ok(H.includes('id="setModelScale" min="45" max="175"'), '人物模型 0.45~1.75');
ok(!H.includes('id="setVoiceVol"'), '语音项已删除');
ok(H.includes('id="setMusicVol"') && H.includes('id="setSfxVol"'), '音乐/音效保留');
ok(H.includes('function bindEditable('), '滑杆数值可点击输入');
ok(H.includes("['setFontScaleVal','font','setFontScale']"), '字体滑杆接入可编辑');
ok(H.includes("['setModelScaleVal','model','setModelScale']"), '模型滑杆接入可编辑');
ok(H.includes('DEFAULT_SETTINGS[key]'), '非法输入回落默认值');
ok(H.includes('else if(scale) v=Math.round(v*100);'), '默认值不再二次乘 100（避免回落成上限）');
ok(/Math\.max\(lo,Math\.min\(hi/.test(js), '超范围取边界值');
ok(/\.set-val input\.set-edit\{/.test(H), '可编辑输入样式');
ok(/\.pause-btn\{[\s\S]{0,400}width:34px;height:34px/.test(H), '暂停键 1:1 方形');
ok(H.includes('.secret-pause{padding:0;width:36px;height:36px;'), '秘境暂停键同为方形');

/* ---------------- 11. 调试台 / 正式版隔离 ---------------- */
['dbgPetLv', 'dbgSkillLv', 'dbgSkillAll', 'dbgSkillUnlockAll', 'dbgSkillCards', 'dbgGiftFill', 'dbgGiftClear']
  .forEach(id => ok(H.includes('id="' + id + '"'), '控制台 DOM#' + id));
['dbgSetSkills', 'dbgUnlockAllSkills', 'dbgAddSkillCards', 'dbgGiftFill', 'dbgGiftClear']
  .forEach(fn => ok(H.includes('function ' + fn + '('), '控制台函数 ' + fn));
ok(H.includes('setSkills:dbgSetSkills') && H.includes('giftFill:dbgGiftFill'), 'MathBrainDebug 暴露技能/礼盒接口');
['game_set_skills', 'game_unlock_skills', 'game_add_skill_cards', 'game_gift_fill', 'game_gift_clear']
  .forEach(n => ok(mcp.includes("name: '" + n + "'"), 'MCP 工具 ' + n));
ok(!release.includes('function dbgGiftFill('), '正式版无礼盒控制台');
ok(!release.includes('function dbgSetSkills('), '正式版无技能控制台');
ok(!/MathBrainDebug|DBG_CONSOLE_/.test(release), '正式版无调试台');
ok(debug.includes('function dbgGiftFill(') && debug.includes('id="dbgGiftFill"'), '调试版保留礼盒控制台');

console.log('\n=== v3.1.4 结果 === 通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);
