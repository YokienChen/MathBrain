/* v2.2.7 排行榜名次修复 + 控制台四项新能力 静态验证 */
const fs=require('fs'),vm=require('vm');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'.build/mcp/server.js','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* 版本号 */
ok(html.includes('<!-- MathBrain v2.5.3 -->'),'HTML顶部v2.5.0');
ok(/versionCode\s+61/.test(gradle),'Gradle versionCode61');
ok(/versionName\s+"2\.5\.3"/.test(gradle),'Gradle versionName2.5.3');
ok(java.includes('return "2.5.3";'),'Bridge version2.5.0');
ok(html.includes("const GAME_VERSION='2.5.3'"),'GAME_VERSION');

/* 排行榜：抽真实函数计算 */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{') depth++; else if(src[i]==='}'){ depth--; if(depth===0){ i++; break; } } }
  return src.slice(m.index,i);
}
function extractConst(src,name){
  const re=new RegExp('const\\s+'+name+'\\s*=[^;]+;');
  const m=re.exec(src); return m?m[0]:null;
}
let src='';
const inheritBlock=js.match(/const PET_INHERIT=\[[^\]]*\];/);
ok(!!inheritBlock,'PET_INHERIT 表'); if(inheritBlock) src+=inheritBlock[0]+'\n';
const rankConst=extractConst(js,'RANK_N');
ok(!!rankConst,'RANK_N'); if(rankConst) src+=rankConst+'\n';
['rankLevelCap','moodToOldLevel','moodToRankLevel','rankLevelToOld','rankCnt','rankPassed','rankOfLevel','pctOfLevel','inheritLevel']
  .forEach(fn=>{ const f=extractFn(js,fn); ok(!!f,'排行榜函数 '+fn); if(f) src+=f+'\n'; });
const ctx={};vm.createContext(ctx);vm.runInContext(src,ctx);
const r=ctx.rankOfLevel;
ok(r(284)>20,'284 级名次应排在 20 名之后（实际 '+r(284)+'）');
ok(r(285)<=20,'285 级名次应不落后于 20 名（实际 '+r(285)+'）');
ok(r(284)>r(285),'284 名次严格落后于 285');
ok(r(283)>r(284)&&r(284)>r(285)&&r(285)>r(286),'283/284/285/286 严格递减');
ok(r(320)===1,'320 级第 1 名（实际 '+r(320)+'）');
ok(r(280)>=r(284),'280 级名次不优于 284');
ok(ctx.moodToRankLevel(25570)===285,'截图第18-20名 Lv.285 映射正确');
ok(ctx.moodToRankLevel(25680)===320,'截图第1名 Lv.320 映射正确');
for(let L=100;L<=320;L++){ if(r(L+1)>r(L)){ ok(false,'名次在 '+L+'→'+(L+1)+' 处倒挂'); break; } }
ok(true,'100-320 级名次单调不倒挂');

/* 控制台钩子（正式版 typeof 保护，调试版才定义变量） */
ok(html.includes("typeof dbgSeasonOverride!=='undefined' && dbgSeasonOverride"),'赛季覆盖钩子');
ok(html.includes("typeof dbgUltUnlimited!=='undefined' && dbgUltUnlimited"),'无限次数钩子');
ok(html.includes("typeof debugFastMode!=='undefined' && debugFastMode && typeof onHit==='function'"),'秘境快速动画钩子');
ok(html.includes("var dbgSeasonOverride=''"),'赛季覆盖变量声明');
ok(html.includes('var dbgUltUnlimited=false'),'无限次数变量声明');
['dbgSetSeason','dbgSetLevels','dbgSetUltUnlimited','dbgUltStart','dbgSecretStart','dbgSecretAuto','dbgUltAuto','dbgStopBattles']
  .forEach(fn=>ok(html.includes('function '+fn+'('),'控制台函数 '+fn));
['setSeason:dbgSetSeason','setLevels:dbgSetLevels','ultUnlimited:dbgSetUltUnlimited',
 'ultStart:dbgUltStart','secretStart:dbgSecretStart','secretAuto:dbgSecretAuto',
 'ultAuto:dbgUltAuto','stopBattles:dbgStopBattles']
  .forEach(s=>ok(html.includes(s),'API '+s));
['dbgSeason','dbgPetLv','dbgLvSpring','dbgLvSummer','dbgLvAutumn','dbgLvWinter','dbgSetLevels',
 'dbgSecretStage','dbgBattleAutoN','dbgBattleAutoMode','dbgUltFresh','dbgSecretStart',
 'dbgSecretAuto','dbgUltStart','dbgUltAuto','dbgBattleStop','dbgUltUnlimited']
  .forEach(id=>ok(html.includes('id="'+id+'"'),'DOM#'+id));
['game_set_season','game_set_levels','game_ult_unlimited','game_secret_auto','game_ult_auto','game_battle_stop']
  .forEach(n=>ok(mcp.includes("name: '"+n+"'"),'MCP工具 '+n));

/* 正式版隔离 */
const release=fs.readFileSync(root+'.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'.build/app/app/src/debug/assets/index.html','utf8');
ok(release.includes("typeof dbgSeasonOverride"),'正式版保留 typeof 保护（行为不变）');
ok(!release.includes("var dbgSeasonOverride=''"),'正式版无赛季覆盖变量');
ok(!release.includes('function dbgSecretAuto('),'正式版无秘境自动答题');
ok(!release.includes('function dbgUltAuto('),'正式版无终极自动答题');
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台');
ok(debug.includes('function dbgSecretAuto(')&&debug.includes('id="dbgUltUnlimited"'),'调试版保留新功能');

console.log('\n=== v2.2.7 结果 === 通过 '+pass+' / 失败 '+fail);
