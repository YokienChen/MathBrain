/* v4.5.0 注入脚本：在 v4.4.4 主文件上叠加「猫咪点击修复 + 平衡性调整」
   前置：rebuild.sh 已依次跑完 inject_v400.js / inject_v430.js */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.5.0 -->')>=0){
  console.log('v4.5.0 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.4.4 -->')<0){
  throw new Error('预期输入是 v4.4.4 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ========== 平衡①：秘境钥匙 40 关 → 35 关，初始只显示 1-35 关 ========== */
must(html,'const SECRET_INIT_LEVEL=40;   // v1.2.0：新用户只显示1-40关，通关最后一关解锁下一关，无上限');
html=html.replace('const SECRET_INIT_LEVEL=40;   // v1.2.0：新用户只显示1-40关，通关最后一关解锁下一关，无上限',
  'const SECRET_INIT_LEVEL=35;   // v4.5.0：新用户只显示1-35关（钥匙线从40提前到35），通关最后一关解锁下一关，无上限');

must(html,'// v8.0：8.0 版本后首次通关第40关及以后秘境关卡，每关发 1 把钥匙（每关仅一次）');
html=html.replace('// v8.0：8.0 版本后首次通关第40关及以后秘境关卡，每关发 1 把钥匙（每关仅一次）',
  '// v8.0：8.0 版本后首次通关秘境关卡发钥匙（每关仅一次）；v4.5.0 起钥匙线从第 40 关提前到第 35 关');

must(html,'function claimSecretKey(level,now){'+NL+'  if(!Number.isInteger(level)||level<40) return 0;');
html=html.replace('function claimSecretKey(level,now){'+NL+'  if(!Number.isInteger(level)||level<40) return 0;',
  'function claimSecretKey(level,now){'+NL+'  if(!Number.isInteger(level)||level<35) return 0;   // v4.5.0：钥匙线 40 → 35');

/* loadV7 过滤器必须同步放宽，否则 35-39 的领取记录会在下次读档时被清掉 */
must(html,'    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=40):[];');
html=html.replace('    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=40):[];',
  '    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=35):[];   // v4.5.0：35 起（同步钥匙线，勿回退到 40）');

/* 老玩家补发：已通关 35-39 关的，每关补 1 把（幂等） */
const cskAnchor=J([
  '  const v7=applyDailyDecay(loadV7(),now);',
  '  if(v7.keyClaimed.indexOf(level)>=0) return 0;',
  '  v7.keyClaimed.push(level);',
  '  v7.keys+=1;',
  '  saveV7(v7);',
  '  return 1;',
  '}'
]);
must(html,cskAnchor);
html=html.replace(cskAnchor,cskAnchor+NL+J([
  '// v4.5.0 补发：老玩家已通关 35-39 关的，每关补发 1 把钥匙（以 keyClaimed 幂等，开机执行一次）',
  'function migrateSecretKeys35(){',
  '  let saves={};',
  '  try{ saves=loadSecretSaves()||{}; }catch(e){ saves={}; }',
  '  let got=0;',
  '  for(let k=35;k<=39;k++){',
  '    const rec=saves[k];',
  '    if(rec&&rec.stars>0){',
  '      const v7=loadV7();',
  '      if(v7.keyClaimed.indexOf(k)<0){',
  '        v7.keyClaimed.push(k);',
  '        v7.keys+=1;',
  '        saveV7(v7);',
  '        got++;',
  '      }',
  '    }',
  '  }',
  '  if(got>0){ try{ setTimeout(function(){ showMilestone(\'钥匙补发 · 钥匙 +\'+got); },900); }catch(e){} }',
  '  return got;',
  '}'
]));

/* 开机执行补发 */
const bootAnchor='V430.init();   // v4.3.0 流量密码：背景 / 动效 / 信息条 / 高光分享';
must(html,bootAnchor);
html=html.replace(bootAnchor,bootAnchor+NL+'try{ migrateSecretKeys35(); }catch(e){}   // v4.5.0：开机补发 35-39 关钥匙（幂等）');

/* ========== 平衡②：简单/普通模式金币结算公式 ========== */
const coinAnchor=J([
  '// 金币结算：reached=达到关卡，start=本局起点，played=打的关数',
  '// 未打满20关打折扣 n=(played/20)^2，基数取 max(reached, start+20)',
  '// v8.0 平衡性调整：最终金币获取 ×4（v7.0 为 ×2，即最初表的 4 倍）',
  'function calcCoinsEarned(reached,start,difficulty){',
  '  const played=Math.max(0,reached-start);',
  '  const base=Math.max(reached,start+20);',
  '  const n=played>=20?1:Math.pow(played/20,2);',
  '  const rate=(DIFF_CFG[difficulty]||DIFF_CFG.hard).coinRate;   // v2.2.0：困难1 / 普通0.5 / 简单0.15',
  '  return Math.round(base*n*4*rate);',
  '}'
]);
must(html,coinAnchor);
html=html.replace(coinAnchor,J([
  '// 金币结算：reached=达到关卡，start=本局起点',
  '// v4.5.0 平衡性调整：简单/普通改为「按绝对关卡逐关计价」，只统计本局实际经过的关卡',
  '//（起点关 → 达到关），防止高起点玩家原地刷差价：',
  '//   简单：0-200 关每关 2 金币（死在 200=400），200 关以上每关 1 金币（死在 500=700）；',
  '//   普通：前 60 关每关 3 金币、之后每关 2 金币（死在 100=260）。',
  '// 困难维持 v8.0 公式：未打满20关打折扣 n=(played/20)^2，基数取 max(reached, start+20)，×4',
  'function calcCoinsEarned(reached,start,difficulty){',
  '  if(difficulty===\'easy\'||difficulty===\'normal\'){',
  '    let c=0;',
  '    const lo=Math.max(1,start);',
  '    const hi=Math.max(lo,reached);',
  '    for(let L=lo;L<=hi;L++) c+=(difficulty===\'easy\')?(L<=200?2:1):(L<=60?3:2);',
  '    return c;',
  '  }',
  '  const played=Math.max(0,reached-start);',
  '  const base=Math.max(reached,start+20);',
  '  const n=played>=20?1:Math.pow(played/20,2);',
  '  const rate=(DIFF_CFG[difficulty]||DIFF_CFG.hard).coinRate;   // v2.2.0：困难1 / 普通0.5 / 简单0.15',
  '  return Math.round(base*n*4*rate);',
  '}'
]));

/* ========== 平衡③：礼盒加成封顶 +400%（金币物品最高 150-300） ========== */
const gbAnchor=J([
  'function giftBonus(){',
  '  const L=loadV7().petLevel;',
  '  if(L<=10) return 0;',
  '  if(L<=30) return 3*(L-10);',
  '  return 60+2*(L-30);',
  '}'
]);
must(html,gbAnchor);
html=html.replace(gbAnchor,J([
  'function giftBonus(){',
  '  const L=loadV7().petLevel;',
  '  if(L<=10) return 0;',
  '  if(L<=30) return 3*(L-10);',
  '  return Math.min(400,60+2*(L-30));   // v4.5.0：加成封顶 +400% —— 金币物品最高 150-300，高等级礼盒期望不再稳定回本',
  '}'
]));
must(html,'/* 宠物等级带来的额外物品加成（%）：1-10 级 0，11 级 3%，每级 +3% 到 30 级 60%，之后每级 +2% */');
html=html.replace('/* 宠物等级带来的额外物品加成（%）：1-10 级 0，11 级 3%，每级 +3% 到 30 级 60%，之后每级 +2% */',
  '/* 宠物等级带来的额外物品加成（%）：1-10 级 0，11 级 3%，每级 +3% 到 30 级 60%，之后每级 +2%；v4.5.0 起上限 400% */');

/* ========== 平衡④：猫咪升级费用 100+20L → 100+15L ========== */
must(html,'// 新等级体系：等级无上限；从等级 L 升到 L+1 花金币 100+20L，L>=30 且 L 为 5 的倍数时另需 1 钥匙');
html=html.replace('// 新等级体系：等级无上限；从等级 L 升到 L+1 花金币 100+20L，L>=30 且 L 为 5 的倍数时另需 1 钥匙',
  '// 新等级体系：等级无上限；从等级 L 升到 L+1 花金币 100+15L（v4.5.0，原 100+20L 太吃金币），L>=30 且 L 为 5 的倍数时另需 1 钥匙');
must(html,'function petPrice(level){ return 100+20*level; }');
html=html.replace('function petPrice(level){ return 100+20*level; }',
  'function petPrice(level){ return 100+15*level; }   // v4.5.0：1→2 花 115，之后每级 +15');

/* ========== 版本号 ========== */
const VER=[
  ['<!-- MathBrain v4.4.4 -->','<!-- MathBrain v4.5.0 -->'],
  ["const GAME_VERSION='4.4.4';","const GAME_VERSION='4.5.0';"],
  ["t('版本号 v4.4.4',GAME_VERSION==='4.4.4');","t('版本号 v4.5.0',GAME_VERSION==='4.5.0');"],
  ['">v4.4.4</span>','">v4.5.0</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ========== 内置自检追加 v4.5.0 断言 ========== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v450.js'),'utf8');
const selfAnchor="  t('版本号 v4.5.0',GAME_VERSION==='4.5.0');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.5.0 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
