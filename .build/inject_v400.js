/* v4.2.0 注入脚本：把排位战 CSS / HTML / JS 合并进主文件 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');

if(html.indexOf('id="rankedEntry"')>=0){
  console.log('已注入过，跳过。');
  process.exit(0);
}

const css=fs.readFileSync(path.join(B,'ranked.css'),'utf8');
const icons=fs.readFileSync(path.join(B,'rank_icons','rank_icons_data.js'),'utf8');
const mod=fs.readFileSync(path.join(B,'ranked_module.js'),'utf8');
const entry=fs.readFileSync(path.join(B,'ranked_entry.html'),'utf8');
const hud=fs.readFileSync(path.join(B,'ranked_hud.html'),'utf8');
const screens=fs.readFileSync(path.join(B,'ranked_screens.html'),'utf8');
const overlays=fs.readFileSync(path.join(B,'ranked_overlays.html'),'utf8');

function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}

/* 1. CSS */
must(html,'</style>');
html=html.replace('</style>', '\n'+css+'\n</style>');

/* 2. 主菜单入口：v4.1.3 起放在「终极挑战」之后、「我的宠物」之前，仍留在模式大框内 */
const EOL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
const entryAnchor='        </div>'+EOL+'      </div>'+EOL+'      <div class="mode-card pet" id="modePet"';
must(html,entryAnchor);
html=html.replace(entryAnchor, '        </div>'+EOL+entry.split('\n').join(EOL)+EOL+'      </div>'+EOL+'      <div class="mode-card pet" id="modePet"');

/* 3. 对局 HUD（替代血条位置）+ 排位答题框 */
must(html,'    <div class="cat-row">');
html=html.replace('    <div class="cat-row">', hud+'\n    <div class="cat-row">');
must(html,'      <div class="input-display" id="inputDisplay"></div>');
html=html.replace('      <div class="input-display" id="inputDisplay"></div>',
  '      <div class="input-display" id="inputDisplay"></div>\n      <div class="eq-boxes rk-boxes" id="rkBoxes"></div>');

/* 3.5 一般模式渲染题目时清掉排位遗留答题框（v4.0.8） */
must(html,'    // v2.3.1：上标用 <sup> 渲染，避免 WebView 字体缺 ⁴ 字形');
html=html.replace('    // v2.3.1：上标用 <sup> 渲染，避免 WebView 字体缺 ⁴ 字形',
  '    // v4.0.8：清掉排位战遗留答题框，否则会冒充本题答题框显示\n' +
  '    const rkbEl=document.getElementById(\'rkBoxes\');\n' +
  '    if(rkbEl){ rkbEl.innerHTML=\'\'; rkbEl.style.display=\'none\'; }\n' +
  '    // v2.3.1：上标用 <sup> 渲染，避免 WebView 字体缺 ⁴ 字形');

/* 4. 大厅 / 结算屏 */
must(html,'  <div class="screen rank-screen" id="rankScreen">');
html=html.replace('  <div class="screen rank-screen" id="rankScreen">', screens+'\n  <div class="screen rank-screen" id="rankScreen">');

/* 5. 全屏浮层 */
must(html,'<div class="star-overlay" id="starOverlay"></div>');
html=html.replace('<div class="star-overlay" id="starOverlay"></div>', overlays+'\n<div class="star-overlay" id="starOverlay"></div>');

/* 6. JS：图标数据 + 模块 */
must(html,'/* ================= 初始化 ================= */');
html=html.replace('/* ================= 初始化 ================= */',
  '/* ================= v4.2.0 排位战数据与模块 ================= */\n'+icons+'\n'+mod+
  '\n\n/* ================= 初始化 ================= */');

/* 7. 启动 */
must(html,'Guard.init();');
html=html.replace('Guard.init();',
  'Guard.init();\nRanked.init();   // v4.2.0 排位战：入口渲染 / 赛季滚动 / 中途退出补结算 / 按钮绑定');

/* 7.5 v4.1.0 起：设置面板加「段位保护」开关 + 默认值（v4.1.1 修好绑定时机） */
const NL=(html.indexOf(String.fromCharCode(13)+String.fromCharCode(10))>=0)?(String.fromCharCode(13)+String.fromCharCode(10)):String.fromCharCode(10);
must(html,'const DEFAULT_SETTINGS={pauseNow:true,music:30');
html=html.replace('const DEFAULT_SETTINGS={pauseNow:true,music:30','const DEFAULT_SETTINGS={pauseNow:true,rankProtect:true,music:30');
must(html,'  s.pauseNow=!!s.pauseNow;');
html=html.replace('  s.pauseNow=!!s.pauseNow;','  s.pauseNow=!!s.pauseNow;'+NL+'  s.rankProtect=s.rankProtect!==false;   // v4.1.0：段位保护默认开启');
const protectGroup=[
'    <div class="set-group">',
'      <h3>🏆 排位</h3>',
'      <div class="set-row"><label for="setRankProtect">段位保护</label><input type="checkbox" id="setRankProtect" checked><span class="set-val" id="setRankProtectVal">开</span></div>',
'      <div style="font-size:.72rem;color:#aab;">开启后，奖杯一旦越过 200 / 800 / 1250 / 1700，就锁在该段之上，输了也不会掉回下一段；更高段位没有保护。关闭后按输赢正常升掉杯，可以去低段位炸鱼。默认为开。</div>',
'    </div>'
].join(NL);
const setAnchor='    <div class="set-group">'+NL+'      <h3>🔠 显示</h3>';
must(html,setAnchor);
html=html.replace(setAnchor,function(){ return protectGroup+NL+setAnchor; });
/* 7.7 v4.1.2：游戏说明里加排位战段落（放在「秘境挑战：」之前，逐字保留换行） */
const helpAnchor='秘境挑战：'+NL+'在秘境关卡中';
must(html,helpAnchor);
const rankHelp='排位战：'+NL+'纯粹的技术比拼！如果您觉得宠物挑战排行榜比的是练度，那么段位比的是速度，段位一共分为快乐儿童至最强大脑多个等级，首次达到新段位还能获得金币奖励。'+NL;
html=html.replace(helpAnchor,function(){ return rankHelp+helpAnchor; });

/* 8. 版本号同步到 4.2.0 */
const VER=[
  ['<!-- MathBrain v3.1.5 -->','<!-- MathBrain v4.2.0 -->'],
  ["const GAME_VERSION='3.1.5';","const GAME_VERSION='4.2.0';"],
  ["t('版本号 v3.1.5',GAME_VERSION==='3.1.5');","t('版本号 v4.2.0',GAME_VERSION==='4.2.0');"],
  ['">v3.1.5</span>','">v4.2.0</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)>=0) html=html.replace(a,b);
});

/* 9. 内置自检追加排位战断言（断言正文放独立文件，避免多层转义） */
const SELF=fs.readFileSync(path.join(B,'selftest_v420.js'),'utf8');
const anchor="  t('版本号 v4.2.0',GAME_VERSION==='4.2.0');";
if(html.indexOf(anchor)>=0) html=html.replace(anchor,function(){ return anchor+String.fromCharCode(10)+SELF; });
else console.log('WARN 自检锚点未找到');

fs.writeFileSync(MAIN,html,'utf8');
console.log('注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
