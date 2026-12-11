/* v4.6.0 注入脚本：新增「神仙试炼」模式（12 关 × 3-4 难度，水枪勇士 vs 火炬） */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.0 -->')>=0){
  console.log('v4.6.0 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.5.5 -->')<0){
  throw new Error('预期输入是 v4.5.5 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== CSS ===== */
const css=fs.readFileSync(path.join(B,'trial.css'),'utf8').replace(/\r\n/g,'\n');
must(html,'</style>');
html=html.replace('</style>','/* ================= v4.6.0 神仙试炼 ================= */\n'+css+'\n</style>');

/* ===== HTML：两个 screen ===== */
const screens=J([
'',
'<!-- ================= v4.6.0 神仙试炼 ================= -->',
'<div class="screen trial-select-screen" id="trialSelectScreen">',
'  <button class="trial-back" id="trialBackBtn">← 返回</button>',
'  <h2 class="trial-title">神 仙 试 炼</h2>',
'  <p class="trial-subtitle">水枪勇士 · 浇灭火炬 · 冲击 101 万 · 无技能纯实力</p>',
'  <div class="trial-grid" id="trialGrid"></div>',
'</div>',
'<div class="screen trial-game-screen" id="trialGameScreen">',
'  <div class="trial-topbar">',
'    <div class="trial-mode-name" id="trialTitle">神仙试炼</div>',
'    <button class="trial-back" id="trialHomeBtn" style="position:static;">退出</button>',
'    <div class="trial-timer" id="trialTimer">0.0s</div>',
'  </div>',
'  <div class="trial-score-row"><span>本局分数（满分 1,010,000）</span><b id="trialScore">0</b></div>',
'  <div class="trial-stage" id="trialStage">',
'    <div class="t6-hero">',
'      <svg viewBox="0 0 120 150" width="118" height="148">',
'        <defs>',
'          <linearGradient id="t6Body" x1="0" y1="0" x2="0" y2="1">',
'            <stop offset="0" stop-color="#4f8fe8"/><stop offset="1" stop-color="#2a5cb8"/>',
'          </linearGradient>',
'          <linearGradient id="t6Gun" x1="0" y1="0" x2="1" y2="0">',
'            <stop offset="0" stop-color="#7c94b8"/><stop offset="1" stop-color="#41597e"/>',
'          </linearGradient>',
'        </defs>',
'        <ellipse cx="52" cy="142" rx="30" ry="6" fill="rgba(0,0,0,.35)"/>',
'        <path d="M34 78 Q30 122 38 138 L66 138 Q72 118 68 80 Z" fill="url(#t6Body)" stroke="#1c3d7a" stroke-width="2"/>',
'        <rect x="40" y="104" width="24" height="8" rx="3" fill="#ffd76e"/>',
'        <circle cx="52" cy="46" r="22" fill="#ffe0bd" stroke="#d9a86c" stroke-width="2"/>',
'        <path d="M32 40 Q34 22 52 22 Q70 22 72 40 Q66 32 52 32 Q38 32 32 40Z" fill="#3a4a6e"/>',
'        <circle cx="53" cy="18" r="7" fill="#3a4a6e"/>',
'        <rect x="31" y="38" width="42" height="8" rx="4" fill="#e04848"/>',
'        <circle cx="46" cy="50" r="2.6" fill="#23304a"/>',
'        <circle cx="60" cy="50" r="2.6" fill="#23304a"/>',
'        <path d="M46 58 Q53 63 60 58" stroke="#b06a3a" stroke-width="2" fill="none" stroke-linecap="round"/>',
'        <path d="M66 86 Q88 74 96 66" stroke="#ffe0bd" stroke-width="10" fill="none" stroke-linecap="round"/>',
'        <rect x="88" y="54" width="26" height="13" rx="5" fill="url(#t6Gun)" stroke="#26374f" stroke-width="2"/>',
'        <rect x="110" y="57" width="8" height="7" rx="2" fill="#93b7ff"/>',
'        <rect x="94" y="64" width="9" height="12" rx="3" fill="#41597e"/>',
'        <path d="M40 92 Q24 96 20 108" stroke="#ffe0bd" stroke-width="9" fill="none" stroke-linecap="round"/>',
'        <circle cx="20" cy="111" r="6" fill="#ffe0bd"/>',
'      </svg>',
'      <div class="t6-water-jet"></div>',
'    </div>',
'    <div class="t6-torch-wrap">',
'      <div class="t6-torchbar"><div id="t6TorchFill"></div></div>',
'      <svg id="t6TorchSvg" viewBox="0 0 120 130" width="120" height="130">',
'        <defs>',
'          <radialGradient id="t6F1" cx="50%" cy="80%" r="65%">',
'            <stop offset="0" stop-color="#fff3b0"/><stop offset="45%" stop-color="#ffb84d"/><stop offset="100%" stop-color="#ff5a2a00"/>',
'          </radialGradient>',
'          <linearGradient id="t6Handle" x1="0" y1="0" x2="1" y2="0">',
'            <stop offset="0" stop-color="#8a5a2b"/><stop offset="1" stop-color="#5e3a1a"/>',
'          </linearGradient>',
'        </defs>',
'        <g id="t6Flame">',
'          <path class="t6-flame-sway" d="M60 10 Q78 34 74 52 Q71 66 60 70 Q49 66 46 52 Q42 34 60 10Z" fill="url(#t6F1)"/>',
'          <path class="t6-flame-sway2" d="M60 26 Q69 40 67 52 Q65 62 60 64 Q55 62 53 52 Q51 40 60 26Z" fill="#ffc95e" opacity=".9"/>',
'          <path class="t6-flame-sway2" d="M60 40 Q64 48 63 55 Q62 60 60 61 Q58 60 57 55 Q56 48 60 40Z" fill="#fff8dc"/>',
'        </g>',
'        <path d="M42 70 L78 70 L72 84 L48 84 Z" fill="#d9a545" stroke="#9a6f22" stroke-width="2"/>',
'        <rect x="55" y="84" width="10" height="40" rx="3" fill="url(#t6Handle)" stroke="#4a2d12" stroke-width="2"/>',
'        <rect x="53" y="94" width="14" height="4" rx="2" fill="#3a2410" opacity=".7"/>',
'        <rect x="53" y="106" width="14" height="4" rx="2" fill="#3a2410" opacity=".7"/>',
'      </svg>',
'    </div>',
'  </div>',
'  <div class="trial-problem-box" id="trialProblemBox"><div id="trialProblemText">…</div></div>',
'  <div class="trial-hint" id="trialHint"></div>',
'  <div class="trial-inputs" id="trialInputs"></div>',
'  <div class="trial-keyboard" id="trialKb"></div>',
'  <div class="trial-cat-row"><span class="trial-cat" id="trialCat">🐈</span><div class="cat-bubble" id="trialCatBubble"></div></div>',
'  <div class="trial-result" id="trialResultPanel">',
'    <div class="t6-res-card">',
'      <div class="t6-res-title">试 炼 完 成</div>',
'      <div class="t6-res-score" id="t6ResScore">0</div>',
'      <div class="t6-res-best" id="t6ResBest"></div>',
'      <div class="t6-res-gold" id="t6ResGold"></div>',
'      <div class="t6-res-btns">',
'        <button id="t6AgainBtn">再来一次</button>',
'        <button id="t6SelectBtn" class="t6-primary">选关</button>',
'      </div>',
'    </div>',
'  </div>',
'  <div class="t6-fx" id="trialFx"></div>',
'</div>',
'',
'']).replace(/\n/g,NL);
must(html,'<div class="screen start-screen" id="startScreen">');
html=html.replace('<div class="screen start-screen" id="startScreen">',screens+'\n<div class="screen start-screen" id="startScreen">');

/* ===== 入口卡（排位战之后） ===== */
const entryCard=J([
'        <div class="mode-card trial-mode" id="modeTrial" style="max-width:300px;margin:0 auto 18px;">',
'          <div class="mode-icon">💧</div>',
'          <div class="mode-title">神仙试炼</div>',
'          <div class="mode-sub">TRIAL</div>',
'          <div class="mode-desc">• 水枪勇士对决火炬，答对就嗞一枪<br>• 12 关 × 普通困难大师地狱<br>• 无技能纯实力 · 满分 1,010,000</div>',
'        </div>',
'']).replace(/\n/g,NL);
const entryAnchor='      <div class="mode-card pet" id="modePet"';
must(html,entryAnchor);
html=html.replace(entryAnchor,entryCard+entryAnchor);

/* ===== JS 模块（v4.6.2 修复：必须注入在调试控制台块之外，否则正式包剔除模块导致手机上点不进去） ===== */
const js=fs.readFileSync(path.join(B,'trial_module.js'),'utf8').replace(/\r\n/g,'\n');
must(html,'/* DBG_CONSOLE_JS_START */');
html=html.replace('/* DBG_CONSOLE_JS_START */','/* ================= v4.6.0 神仙试炼模块 ================= */\n'+js+'\n\n/* DBG_CONSOLE_JS_START */');

/* ===== loadV7 白名单迁移：trial 字段 ===== */
const v7Anchor=J([
  '    out.qa=Math.max(0,Math.floor(Number(o.qa)||0));',
  '    out.sv=1;'
]);
must(html,v7Anchor);
html=html.replace(v7Anchor,J([
  '    out.qa=Math.max(0,Math.floor(Number(o.qa)||0));',
  '    /* v4.6.0：神仙试炼最高分与首次完成标记 */',
  '    const t6src=(o.trial&&typeof o.trial===\'object\')?o.trial:{};',
  '    out.trial={',
  '      best:(t6src.best&&typeof t6src.best===\'object\')?(()=>{ const b={}; Object.keys(t6src.best).forEach(k=>{ const n=Math.max(0,Math.floor(Number(t6src.best[k])||0)); if(n>0) b[k]=n; }); return b; })():{},',
  '      done:(t6src.done&&typeof t6src.done===\'object\')?(()=>{ const d2={}; Object.keys(t6src.done).forEach(k=>{ if(t6src.done[k]) d2[k]=true; }); return d2; })():{}',
  '    };',
  '    out.sv=1;'
]));

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.5.5 -->','<!-- MathBrain v4.6.0 -->'],
  ["const GAME_VERSION='4.5.5';","const GAME_VERSION='4.6.0';"],
  ["t('版本号 v4.5.5',GAME_VERSION==='4.5.5');","t('版本号 v4.6.0',GAME_VERSION==='4.6.0');"],
  ['">v4.5.5</span>','">v4.6.0</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.6.0 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v460.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('版本号 v4.6.0',GAME_VERSION==='4.6.0');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.0 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
