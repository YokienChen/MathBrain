/* v2.2.8 小学乘法注入 + 比大小困难比例收紧 静态验证 */
const fs=require('fs');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'.build/mcp/server.js','utf8');
const release=fs.readFileSync(root+'.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'.build/app/app/src/debug/assets/index.html','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
function count(s,sub){ let n=0,i=0; while((i=s.indexOf(sub,i))>=0){n++;i+=sub.length;} return n; }

/* 版本号 */
ok(html.includes('<!-- MathBrain v2.5.2 -->'),'HTML顶部v2.5.0');
ok(html.includes("const GAME_VERSION='2.5.2'"),'GAME_VERSION 2.5.0');
ok(html.includes("t('版本号 v2.5.2',GAME_VERSION==='2.5.2')"),'自检版本号');
ok(html.includes('>v2.5.2</span>'),'控制台标题版本号');
ok(/versionCode\s+60/.test(gradle),'Gradle versionCode60');
ok(/versionName\s+"2\.5\.2"/.test(gradle),'Gradle versionName2.5.2');
ok(java.includes('return "2.5.2";'),'Bridge version2.5.0');
ok(mcp.includes("version: '2.5.2'"),'MCP serverInfo 版本');

/* 小学乘法注入：窗口与上限公式 */
ok(html.includes('/* ===== v2.2.8 小学乘法注入'), 'v2.2.8 注释区块');
ok(html.includes("function elemCap1x2(disp){"),'elemCap1x2 函数');
ok(html.includes("currentDifficulty==='easy' ? Math.floor((disp-44)/4) : Math.floor((disp-13.2)/1.2)"),'两位因数上限公式（简单/普通）');
ok(html.includes('function tryElemCalc(disp){'),'tryElemCalc 函数');
ok(html.includes("if(currentDifficulty==='hard') return null;"),'困难模式不注入');
ok(html.includes("if(disp>=401&&disp<=485&&Math.random()<0.25) return {k:'2x2s'}"),'简单 401-485 两位×两位 ≤25%');
ok(html.includes("if(disp>=131&&disp<=440&&Math.random()<0.5)  return {k:'1x2',cap:elemCap1x2(disp)}"),'简单 131-440 一位×两位');
ok(html.includes("if(disp>=71&&disp<=150&&Math.random()<0.5)   return {k:'1x1'}"),'简单 71-150 一位×一位');
ok(html.includes("if(disp>=40&&disp<=132&&Math.random()<0.5)   return {k:'1x2',cap:elemCap1x2(disp)}"),'普通 40-132 一位×两位');
ok(html.includes('function genElemMul(el){'),'genElemMul 函数');
ok(html.includes('const a=getRandomInt(2,9),b=getRandomInt(2,9);           // 一位数因数不得为 1'),'1x1 因数 2-9');
ok(html.includes('const hi=Math.min(99,Math.max(11,el.cap));               // 两位数因数不得为 10 → 11..cap'),'1x2 两位因数 11..cap');
ok(html.includes('const b=getRandomInt(11,hi);'),'1x2 两位因数下限 11');
ok(html.includes('const sp=[11,12,15][getRandomInt(0,2)];'),'2x2s 特殊因数 11/12/15');
ok(html.includes('const b=getRandomInt(11,99);'),'2x2s 另一因数 11-99');

/* 出题入口接入 */
ok(html.includes("const elem=(typeof dbgForce==='undefined'||!dbgForce.kind)?tryElemCalc(currentStage):null;"),'generateProblem 注入入口（强制题型时跳过）');
ok(html.includes('if(elem) genElemMul(elem);'),'命中则生成小学题');
ok(count(html,'tryElemCalc(currentStage)')>=1,'按显示关卡判定');

/* 比大小：仅困难收紧上限 */
ok(html.includes("// v2.2.8：仅困难模式继续收紧上限（简单/普通保持 99% 不变），下限 98% 不变"),'v2.2.8 比例注释');
ok(html.includes("  if(currentDifficulty==='hard'){\r\n    if(stage>=500) return [0.98,0.9993];  // 500+"),'500+ 上限 99.93%');
ok(html.includes("if(stage>=420) return [0.98,0.9985];  // 420-499"),'420-499 上限 99.85%');
ok(html.includes("if(stage>=340) return [0.98,0.997];   // 340-419"),'340-419 上限 99.7%');
ok(html.includes("if(stage>=270) return [0.98,0.995];   // 270-339"),'270-339 上限 99.5%');
ok(html.includes("return [0.98,0.99];                   // 220+"),'220-269 与简单/普通仍 99%');

/* 双版本资源：新功能双版本保留、控制台仅调试版 */
ok(release.includes('function tryElemCalc(disp){'),'正式版含小学注入');
ok(release.includes('if(stage>=500) return [0.98,0.9993];'),'正式版含比例收紧');
ok(debug.includes('function tryElemCalc(disp){')&&debug.includes('if(stage>=500) return [0.98,0.9993];'),'调试版含全部新功能');
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');

/* 公式抽样复算（与实现同式的期望值） */
function capEasy(d){ return Math.floor((d-44)/4); }
function capNormal(d){ return Math.floor((d-13.2)/1.2); }
ok(capEasy(131)===21&&capEasy(300)===64&&capEasy(440)===99,'简单上限抽样 21/64/99');
ok(capNormal(40)===22&&capNormal(80)===55&&capNormal(132)===99,'普通上限抽样 22/55/99');
ok(capEasy(88)===11&&capNormal(29)===13,'下限外推合理');

console.log('\n=== v2.2.8 结果 === 通过 '+pass+' / 失败 '+fail);
if(fail) process.exitCode=1;
