/* v4.0.13 注入脚本：把排位战 CSS / HTML / JS 合并进主文件 */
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

/* 2. 主菜单入口（放在模式选择之上，作为首要入口） */
must(html,'      <div class="mode-select-label">');
html=html.replace('      <div class="mode-select-label">', entry+'\n      <div class="mode-select-label">');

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
  '/* ================= v4.0.13 排位战数据与模块 ================= */\n'+icons+'\n'+mod+
  '\n\n/* ================= 初始化 ================= */');

/* 7. 启动 */
must(html,'Guard.init();');
html=html.replace('Guard.init();',
  'Guard.init();\nRanked.init();   // v4.0.13 排位战：入口渲染 / 赛季滚动 / 中途退出补结算 / 按钮绑定');

/* 8. 版本号同步到 4.0.13 */
const VER=[
  ['<!-- MathBrain v3.1.5 -->','<!-- MathBrain v4.0.13 -->'],
  ["const GAME_VERSION='3.1.5';","const GAME_VERSION='4.0.13';"],
  ["t('版本号 v3.1.5',GAME_VERSION==='3.1.5');","t('版本号 v4.0.13',GAME_VERSION==='4.0.13');"],
  ['">v3.1.5</span>','">v4.0.13</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)>=0) html=html.replace(a,b);
});

/* 9. 内置自检追加排位战断言 */
const SELF="  t('排位段位映射', Ranked.posOf(3400).t===4 && Ranked.posOf(3400).s===0 && Ranked.posOf(7999).t===6);\n"+
  "  t('排位对手速率', Math.abs(Ranked.kOf(0)-0.06)<1e-9 && Math.abs(Ranked.kOf(5500)-0.06)<1e-9 && Math.abs(Ranked.kOf(8000)-0.07)<1e-9 && Math.abs(Ranked.kOf(10000)-0.09)<1e-9 && Math.abs(Ranked.kOf(10400)-0.09364)<1e-5);\n"+
  "  t('排位无比大小', (function(){ for(var i=0;i<500;i++){ var q=Ranked.genQuestion(i*21); if(q.kind==='cmp'||/\\?/.test(q.html)) return false; } return true; })());\n"+
  "  t('答题框互斥', (function(){ Ranked.__dev.clearRkBoxes(); var w=document.getElementById('rkBoxes'); return !!w && w.children.length===0 && w.style.display==='none'; })());\n"+
  "  t('每题得分 1600-(用时+4错)*40', Ranked.__dev.qGain(0,0)===1600 && Ranked.__dev.qGain(5,0)===1400 && Ranked.__dev.qGain(10,0)===1200 && Ranked.__dev.qGain(10,1)===1040 && Ranked.__dev.qGain(0,5)===800);\n"+
  "  t('乘法无0结尾', (function(){ for(var i=0;i<800;i++){ var q=Ranked.genQuestion(i*13); if(q.kind!=='num') continue; var m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/); if(m&&((+m[1])%10===0||(+m[2])%10===0)) return false; } return true; })());\n"+
  "  t('传奇追加扣杯', Ranked.__dev.legendDelta(10400,1)===31 && Ranked.__dev.legendDelta(10400,5)===-2 && Ranked.__dev.legendDelta(20000,1)===20 && Ranked.__dev.legendDelta(20000,3)===0);\n"+
  "  t('高中拼分+42', Ranked.__dev.winTrophy(2000,3000)===42 && Ranked.__dev.winTrophy(2999,3000)===42 && Ranked.__dev.winTrophy(1000,2000)===32 && Ranked.__dev.killLeadOf(3400)===3000);\n"+
  "  t('排位幼儿分组', Ranked.__dev.groupOf(Ranked.posOf(0))===0 && Ranked.__dev.groupOf(Ranked.posOf(100))===1 && Ranked.__dev.groupOf(Ranked.posOf(200))===1 && Ranked.__dev.groupOf(Ranked.posOf(300))===2);\n"+
  "  t('初一去一位数乘一位数', Ranked.__dev.types[6].indexOf('mul11')<0 && Ranked.__dev.types[6].indexOf('sys1x')>=0 && Ranked.__dev.types[5].indexOf('mul11')<0 && Ranked.__dev.types[4].indexOf('mul11')>=0);\n"+
  "  t('初一简单二元一次', (function(){ var q=Ranked.__dev.qSys1x(8); return q.kind==='sys' && q.ans.length===2 && /x/.test(q.html); })());\n"+
  "  t('三位×三位因数上限', (function(){ var bad=0; for(var i=0;i<500;i++){ var q=Ranked.genQuestion(2500); if(q.kind==='num'&&q.html.indexOf('×')>0){ var n=q.html.replace(/<[^>]+>/g,'').split(' × '); if(+n[0]>199||+n[1]>199) bad++; } var p=Ranked.genQuestion(3400); if(p.kind==='num'&&p.html.indexOf('×')>0){ var m=p.html.replace(/<[^>]+>/g,'').split(' × '); if(+m[0]>499||+m[1]>499) bad++; } } return bad===0; })());\n"+
  "  t('研究生题型', Ranked.__dev.types[11].join(',')==='mul33u,eq3,sys3');\n"+
  "  t('一元三次答案±7', (function(){ for(var i=0;i<300;i++){ var q=Ranked.__dev.qEq3(); var r=+q.ans[0]; if(!/x³/.test(q.html)||!isFinite(r)) return false; if(Math.abs(r)>7||r===0||Math.round(r)!==r) return false; } return true; })());\n"+
  "  t('排位出题', (function(){ for(var i=0;i<120;i++){ var q=Ranked.genQuestion(i*70); if(!q||!q.html||!q.ans||!q.ans.length) return false; } return true; })());\n"+
  "  t('速胜奖杯=60-用时/10', Ranked.__dev.koTrophy(10)===59 && Ranked.__dev.koTrophy(20)===58 && Ranked.__dev.koTrophy(180)===42);\n"+
  "  t('对局内退出按钮', !!document.getElementById('rkQuit'));\n"+
  "  t('三元一次答案±6', (function(){ for(var i=0;i<400;i++){ var q=Ranked.genQuestion(5000); if(q.kind==='sys'&&q.ans.length===3){ if(q.n!==3) return false; if((q.html.match(/sys-line/g)||[]).length!==3) return false; for(var j=0;j<3;j++) if(Math.abs(+q.ans[j])>6) return false; } } return true; })());\n"+
  "  t('大学三元一次全1式', (function(){ for(var i=0;i<400;i++){ var q=Ranked.genQuestion(3400); if(q.kind!=='sys'||q.ans.length!==3) continue; if(!/x \\+ y \\+ z = -?\\d+/.test(q.html)) return false; } return true; })());\n"+
  "  t('全段位三元一次全1式', (function(){ var cs=[3400,4600,5000,6500,8000]; for(var k=0;k<cs.length;k++){ for(var i=0;i<150;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind!=='sys'||q.ans.length!==3) continue; if(!/x \\+ y \\+ z = -?\\d+/.test(q.html)) return false; } } return true; })());\n"+
  "  t('三元一次三行x系数全1', (function(){ function rows(q){ return q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); } for(var k=0;k<800;k++){ var q=Ranked.genQuestion(5000); if(q.kind!=='sys'||q.ans.length!==3) continue; var L=rows(q); if(L.length!==3) return false; for(var j=0;j<3;j++){ if(L[j].charAt(0)!=='x') return false; if(/(?:^|[^0-9])([4-9]|[1-9]\\d)[yz]/.test(L[j])) return false; if(/0[yz]/.test(L[j])) return false; } } return true; })());\n"+
  "  t('三元一次剩余系数±3', (function(){ for(var k=0;k<600;k++){ var q=Ranked.__dev.qSys(3,6,{xOne:true}); var L=q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); for(var j=1;j<3;j++){ var m=L[j].match(/([+−-])\\s*(\\d*)\\s*([yz])/g)||[]; if(m.length!==2) return false; for(var t=0;t<m.length;t++){ var d=m[t].match(/(\\d+)/); if(d&&+d[1]>3) return false; } } } return true; })());\n"+
  "  t('三元一次减速60%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'sys',n:3}; var a=D.triSlow(),f=D.slowFactor(); S.locked=true; var b=D.triSlow(); S.q={kind:'num'}; S.locked=false; var c=D.triSlow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.TRI_SLOW===0.6&&Math.abs(f-0.4)<1e-9; })());\n"+
  "  t('一元三次减速15%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'num',cubic:true}; var a=D.eq3Slow(),f=D.slowFactor(); S.locked=true; var b=D.eq3Slow(); S.q={kind:'num'}; S.locked=false; var c=D.eq3Slow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.EQ3_SLOW===0.15&&Math.abs(f-0.85)<1e-9; })());\n"+
  "  t('低段位方程解≤15', (function(){ var cs=[1900,2200,2500]; for(var k=0;k<cs.length;k++){ for(var i=0;i<300;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind==='eq'){ if(q.ans.length!==2) return false; var a=q.ans.map(Number); if(a[0]>15||a[1]>15) return false; } if(q.kind==='sys'){ for(var j=0;j<q.ans.length;j++) if(Math.abs(+q.ans[j])>15) return false; } } } return true; })());\n"+
  "  t('大学及以上三次方程三根', (function(){ var cs=[3400,5000,8000]; for(var k=0;k<cs.length;k++){ for(var i=0;i<200;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind!=='eq') continue; if(q.ans.length!==3) return false; if((q.labels||[]).length!==3) return false; var a=q.ans.map(Number); var s={}; for(var j=0;j<3;j++){ if(a[j]===0||Math.abs(a[j])>7) return false; if(s[a[j]]) return false; s[a[j]]=1; } if(!/x³/.test(q.html)||!/= 0$/.test(q.html.replace(/<[^>]+>/g,''))) return false; } } return true; })());\n"+
  "  t('大学及以上无一元二次', (function(){ var cs=[3400,5000,6500,8000]; for(var k=0;k<cs.length;k++){ var ts=Ranked.__dev.types[Ranked.__dev.groupOf(Ranked.posOf(cs[k]))]; if(ts.indexOf('eq2l')>=0||ts.indexOf('eq2m')>=0||ts.indexOf('eq2s')>=0) return false; if(ts.join(',')!=='mul33u,eq3,sys3') return false; } return true; })());\n"+
  "  t('大学及以上三类各1/3', (function(){ var cs=[3400,5000,8000]; for(var k=0;k<cs.length;k++){ var w=Ranked.__dev.weights[Ranked.__dev.groupOf(Ranked.posOf(cs[k]))]; if(w.join(',')!=='1,1,1') return false; } return true; })());\n"+
  "  t('三元一次12项全为正', (function(){ for(var i=0;i<600;i++){ var q=Ranked.__dev.qSys(3,5,{xOne:true,posAll:true}); var L=q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); if(L.length!==3) return false; for(var j=0;j<3;j++){ if(/[−-]/.test(L[j])) return false; } for(var m=0;m<3;m++) if(+q.ans[m]<0||+q.ans[m]>5) return false; } return true; })());\n"+
  "  t('二元一次x系数为正', (function(){ for(var i=0;i<600;i++){ var q=Ranked.__dev.qSys(2,15,{xPos:true}); var L=q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); for(var j=0;j<L.length;j++){ if(/^[−-]/.test(L[j])) return false; if(!/^x( |$)/.test(L[j])&&!/^\\d+x/.test(L[j])) return false; } } return true; })());\n"+
  "  t('一元二次系数≤500', (function(){ var cs=[1900,2200,2500]; for(var k=0;k<cs.length;k++){ for(var i=0;i<300;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind!=='eq') continue; var t=q.html.replace(/<[^>]+>/g,'').replace(/²/g,'^2').replace(/−/g,'-').replace(/\s/g,''); var seg=t.replace(/=0$/,'').replace(/-/g,'+-').split('+'); for(var j=0;j<seg.length;j++){ var m=seg[j].match(/^(-?)(\d*)/); if(m[2]!==''&&+m[2]>500) return false; } } } return true; })());\n"+
  "  t('二元一次减速20%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'sys',n:2,ans:['1','2']}; var a=D.sys2Slow(),f=D.slowFactor(); S.locked=true; var b=D.sys2Slow(); S.q={kind:'sys',n:3,ans:['1','2','3']}; S.locked=false; var c=D.sys2Slow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.SYS2_SLOW===0.2&&Math.abs(f-0.8)<1e-9; })());\n";
const anchor="  t('版本号 v4.0.13',GAME_VERSION==='4.0.13');";
if(html.indexOf(anchor)>=0) html=html.replace(anchor,anchor+"\n"+SELF);
else console.log('WARN 自检锚点未找到');

fs.writeFileSync(MAIN,html,'utf8');
console.log('注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
