/* v4.3.0 注入脚本：在 v4.2.0 主文件上叠加「流量密码」前端改造 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('id="v430Bg"')>=0){
  console.log('v4.3.0 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.2.0 -->')<0){
  throw new Error('预期输入是 v4.2.0 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function add(text){ return text.split('\n').join(NL); }

const css=fs.readFileSync(path.join(B,'viral.css'),'utf8');
const mod=fs.readFileSync(path.join(B,'viral_module.js'),'utf8');
const selfTest=fs.readFileSync(path.join(B,'selftest_v430.js'),'utf8');

/* 1. CSS */
must(html,'</style>');
html=html.replace('</style>', '\n'+css+'\n</style>');

/* 2. 动态背景画布：body 第一个子元素 */
must(html,'<body>');
html=html.replace('<body>','<body>\n<canvas id="v430Bg" aria-hidden="true"></canvas>');

/* 3. 对局信息条：放在血条上方 */
const strip=add([
'    <div class="v430-strip" id="v430Strip">',
'      <div class="v430-chip combo"><span>连击</span><b id="v430Combo">×0</b></div>',
'      <div class="v430-chip speed"><span>节奏</span><b id="v430Speed">—</b></div>',
'      <div class="v430-chip"><span>纪录</span><b id="v430Best">0</b></div>',
'      <div class="v430-chip tier"><span>段位</span><b id="v430Tier">排位战</b></div>',
'    </div>'
].join('\n'));
must(html,'    <div class="life-bar-wrap">');
html=html.replace('    <div class="life-bar-wrap">', strip+NL+'    <div class="life-bar-wrap">');

/* 4. 结算页高光板 + 分享按钮 */
const highlight=add([
'    <div class="v430-highlight" id="v430Highlight" style="display:none;"></div>'
].join('\n'));
must(html,'    <div class="result-actions" id="resultActions">');
html=html.replace('    <div class="result-actions" id="resultActions">', highlight+NL+'    <div class="result-actions" id="resultActions">');
const shareBtn=add([
'      <button class="result-restart v430-share" id="v430ShareBtn" style="display:none;">生成高光卡片</button>'
].join('\n'));
const backAnchor='      <button class="result-restart" id="backMenuBtn">返回 ☰</button>';
must(html,backAnchor);
html=html.replace(backAnchor, backAnchor+NL+shareBtn);

/* 5. 全屏浮层：连击横幅 / 吃鸡时刻 / 高光卡片 */
const overlays=add([
'<div class="v430-banner" id="v430Banner"><div class="v430-banner-main" id="v430BannerMain"></div><div class="v430-banner-sub" id="v430BannerSub"></div></div>',
'<div class="v430-chicken" id="v430Chicken">',
'  <div class="v430-rays"></div>',
'  <div class="v430-chicken-inner">',
'    <div class="v430-chicken-kicker" id="v430ChickenKicker">淘 汰 赛 冠 军</div>',
'    <div class="v430-chicken-title" id="v430ChickenTitle">大吉大利 · 今晚吃鸡</div>',
'    <div class="v430-chicken-rank" id="v430ChickenRank">第 1 名 / 10</div>',
'    <div class="v430-chicken-stats" id="v430ChickenStats"></div>',
'    <div class="v430-chicken-btns">',
'      <button class="v430-gold-btn" id="v430ChickenCard" type="button">生成高光卡片</button>',
'      <button class="v430-ghost-btn" id="v430ChickenClose" type="button">继续游戏</button>',
'    </div>',
'  </div>',
'</div>',
'<div class="v430-card-modal" id="v430CardModal">',
'  <img id="v430CardImg" alt="本局高光卡片">',
'  <div class="v430-card-tip" id="v430CardTip">长按图片保存，或点下方按钮直接保存</div>',
'  <div class="v430-card-btns">',
'    <button class="v430-gold-btn" id="v430CardSave" type="button">保存图片</button>',
'    <button class="v430-ghost-btn" id="v430CardCopy" type="button">复制战绩文案</button>',
'    <button class="v430-ghost-btn" id="v430CardClose" type="button">关闭</button>',
'  </div>',
'</div>'
].join('\n'));
const starAnchor='<div class="star-overlay" id="starOverlay"></div>';
must(html,starAnchor);
html=html.replace(starAnchor, overlays+NL+starAnchor);

/* 6. 设置面板：动效强度 */
const setGroup=add([
'    <div class="set-group">',
'      <h3>特效</h3>',
'      <div class="set-row"><label for="setFxLevel">动效强度</label><select id="setFxLevel"><option value="2">全开（推荐）</option><option value="1">精简</option><option value="0">关闭</option></select><span class="set-val" id="setFxLevelVal">全开（推荐）</span></div>',
'      <div class="v430-set-note">全开包含动态星云背景、答题粒子 / 震动、连击横幅与冠军时刻；低配机可切精简或关闭。</div>',
'    </div>'
].join('\n'));
const setAnchor='    <div class="set-group">'+NL+'      <h3>🔠 显示</h3>';
must(html,setAnchor);
html=html.replace(setAnchor, setGroup+NL+setAnchor);

/* 7. 前端引擎 JS */
const jsAnchor='/* ================= 初始化 ================= */';
must(html,jsAnchor);
html=html.replace(jsAnchor,
  '/* ==========================================================================\n'+
  '   v4.3.0 流量密码前端引擎\n'+
  '   ========================================================================== */\n'+mod+
  '\n\n/* ================= 初始化 ================= */');

/* 8. 启动引擎 */
must(html,'Guard.init();');
html=html.replace('Guard.init();','Guard.init();\nV430.init();   // v4.3.0 流量密码：背景 / 动效 / 信息条 / 高光分享');

/* 9. 设置项：默认值与归一化 */
const defAnchor='const DEFAULT_SETTINGS={pauseNow:true,rankProtect:true,music:30';
must(html,defAnchor);
html=html.replace(defAnchor,'const DEFAULT_SETTINGS={pauseNow:true,rankProtect:true,fx:2,music:30');
const normAnchor='  s.rankProtect=s.rankProtect!==false;';
must(html,normAnchor);
html=html.replace(normAnchor,normAnchor+NL+'  s.fx=(s.fx===0||s.fx===1)?s.fx:2;   // v4.3.0：动效强度默认全开');

/* 10. 设置面板同步 */
const syncAnchor="    el('setMusicPitchVal').textContent=(settings.bgmPitch>0?'+':'')+settings.bgmPitch;"+NL+
  "    el('setSfxPitch').value=settings.sfxPitch;"+NL+
  "    el('setSfxPitchVal').textContent=(settings.sfxPitch>0?'+':'')+settings.sfxPitch;";
must(html,syncAnchor);
html=html.replace(syncAnchor, syncAnchor+NL+
  "    if(el('setFxLevel')){ el('setFxLevel').value=String(settings.fx); el('setFxLevelVal').textContent=['关闭','精简','全开（推荐）'][settings.fx]||'全开（推荐）'; }");

/* 11. 一般模式钩子：只加反馈，不改判题与计分 */
function hook(anchor,addition){
  must(html,anchor);
  html=html.replace(anchor,anchor+NL+addition);
}
hook('  AudioSys.music(currentMode);                    // v2.5.0：各模式不同背景音乐'+NL+'  startTime=Date.now();updateTimer();',
     '  startTime=Date.now();updateTimer();'+NL+'  V430.startRun();');
hook('  scoreValue.textContent=Math.round(score);','  V430.updateStrip();');
hook('    score+=Math.ceil(a*b*c);','    V430.onCorrect({gain:Math.ceil(a*b*c),streak:streak,elapsed:elapsed});');
hook('    streak-=2;','    V430.onWrong();');
hook("  resultScreen.style.display='flex';",'  V430.onRunEnd();');

/* 12. 排位钩子 */
hook('  S.startMs=Date.now();','  V430.startRanked();');
hook('function renderHud(){',"  V430.updateRankedStrip(typeof S!=='undefined'?S:null);");
hook('    S.myScore+=gain;','    V430.onRankCorrect({gain:gain,elapsed:t});');
hook('    S.wrong++;','    V430.onRankWrong();');
hook('function showResult(res){','  V430.onRankResult(res);');

/* 12.5 v4.4.0 秘境 / 终极挑战里程碑 + 敌人炸碎 */
hook('  sec.monText.textContent=Math.ceil(s.enemyHP)+\' / \'+s.enemyMax;',
     '  V430.secretMilestone(s.enemyHP,s.enemyMax);');
hook("  sec.levelTitle.textContent='第 '+k+' 关 · 炎魔';",
     '  V430.resetSecretMs();');
// v4.4.2：炎魔炸碎后样式会残留（opacity:0），进新关卡必须复位，否则看不见炎魔
hook("  sec.levelTitle.textContent='第 '+k+' 关 · 炎魔';",
     '  V430.resetEnemy();');
hook('    s.stage++;','    V430.ultMilestone(s.stage);');
// 敌人被炸死：碎片爆散 + 淡出，约 1 秒后再结算（集束炸弹与普通炸弹两处）
(function(){
  const anchor=NL+'      if(s.enemyHP<=0){ s.clusterStacks=[]; secretFinish(true); return; }';
  const n=html.split(anchor).length-1;
  if(n!==2) throw new Error('敌人死亡锚点数量异常('+n+')');
  html=html.split(anchor).join(
    NL+'      if(s.enemyHP<=0){ s.clusterStacks=[]; V430.enemyShatter(\'monsterFighter\',function(){ secretFinish(true); }); return; }');
})();

/* 12.6 v4.4.0 平衡性：技能升级金币 20x（水晶消耗不变） */
const goldAnchor='  const gold=L<=5?20*L:(L<=10?30*L-50:50*L-250);';
must(html,goldAnchor);
html=html.replace(goldAnchor,
  '  const gold=20*L;   // v4.4.0：第 x 级升到下一级需要 20x 金币');

/* 12.7 v4.4.0 排位赛也累计礼盒进度（每 30 题一个礼盒） */
hook('    S.myScore+=gain;','    countQuestion();   // v4.4.0：排位赛同样累计礼盒进度');

/* 12.8 v4.4.1 一般模式 10n 关庆祝音改柔和（只改这一处，排位/礼盒/终极的 star 音不变）
   10n+5 关播的是猫咪语音 voice('cat')：同一素材、extra=4/2、音量 0.50/0.32。
   原 10n 关的 star 音：extra=0（比猫咪低 4 个半音，尖锐）+ 34 颗星每颗播一次。
   统一成后者：庆祝音改用 extra=4（与猫咪语音同档）、音量 0.30，并节流到每 6 颗播一次。 */
const sfxAnchor="    if(name==='star'){ this.sampleSfx(0,0.60); }";
must(html,sfxAnchor);
html=html.replace(sfxAnchor, sfxAnchor+NL+
  "    else if(name==='milestone'){ this.sampleSfx(4,0.30); }   // v4.4.1：10n 关庆祝音，对齐猫咪语音音高，不尖锐");
// 星光粒子原本每颗都播一次 star（34 连播很刺耳）→ 改为每 6 颗播一次柔和里程碑音
const starSfxAnchor="    AudioSys.sfx('star');                       // v2.5.0：边缘星光音效";
must(html,starSfxAnchor);
html=html.replace(starSfxAnchor,
  "    if(i%6===0) AudioSys.sfx('milestone');               // v4.4.1：改用柔和里程碑音，并节流避免刺耳");

const VER=[
  ['<!-- MathBrain v4.2.0 -->','<!-- MathBrain v4.4.4 -->'],
  ["const GAME_VERSION='4.2.0';","const GAME_VERSION='4.4.4';"],
  ["t('版本号 v4.2.0',GAME_VERSION==='4.2.0');","t('版本号 v4.4.4',GAME_VERSION==='4.4.4');"],
  ['">v4.2.0</span>','">v4.4.4</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* 14. 内置自检追加 v4.3.0 断言 */
const selfAnchor="  t('版本号 v4.4.4',GAME_VERSION==='4.4.4');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.3.0 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
