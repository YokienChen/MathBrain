/* v2.2.x 难度选择 / 关卡放大 / 金币倍率 / 热身 / 结算显示 验证 */
const fs=require('fs'),vm=require('vm');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
function close(a,b,t){ return Math.abs(a-b)<=(t||1e-6); }
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* ---------- 版本号 ---------- */
ok(html.includes('<!-- MathBrain v3.1.5 -->'),'HTML顶部v2.5.0');
ok(/versionCode\s+70/.test(gradle),'Gradle versionCode69');
ok(/versionName\s+"3\.1\.5"/.test(gradle),'Gradle versionName3.1.4');
ok(java.includes('return "3.1.5";'),'Bridge version2.5.0');

/* ---------- DOM 与文案 ---------- */
['diffModal','diffModalTitle','diffOptions','diffFromStart','diffStartBtn','diffCancelBtn','resultDifficulty']
  .forEach(id=>ok(html.includes('id="'+id+'"'),'DOM#'+id));
ok(!html.includes('id="diffModalMsg"'),'已删除难度介绍白字');
ok(!html.includes('diff-option-desc'),'v2.2.2 已删除三档难度说明行');
['🔥 困难（经典）','⚔️ 普通','🌱 简单'].forEach(s=>ok(html.includes(s),'保留档位标题:'+s));
ok(html.includes('data-diff="hard"')&&html.includes('data-diff="normal"')&&html.includes('data-diff="easy"'),'三档难度选项');
ok(html.includes('本次难度：')&&html.includes('id="resultDifficulty"'),'结算显示难度');
ok(html.includes('从头开始（不按历史最高关定制热身）'),'从头开始勾选框');
ok(!html.includes('id="percentileRow"')&&!html.includes('id="progressRow"'),'v3.1.4 已移除击败百分比结算');
ok(html.includes('id="diffModal"')&&html.includes("m.style.display='flex'"),'难度弹窗显示逻辑');
ok(html.includes("window.addEventListener('DOMContentLoaded',initDiffModal)"),'弹窗绑定在DOMContentLoaded');

/* ---------- 抽取核心逻辑 ---------- */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{') depth++; else if(src[i]==='}'){ depth--; if(depth===0){ i++; break; } } }
  return src.slice(m.index,i);
}
let src='';
const cfgBlock=js.match(/const DIFF_CFG=\{[\s\S]*?\n\};/);
ok(!!cfgBlock,'DIFF_CFG 表存在'); if(cfgBlock) src+=cfgBlock[0]+'\n';
src+='let currentDifficulty="hard";\nlet fromStartRun=false;\nlet startStage=1;\n';
const fns=['difficultyCfg','contentFromDisplay','specialFromDisplay','warmupStage','calcCoinsEarned'];
for(const fn of fns){ const f=extractFn(js,fn); ok(!!f,'函数存在:'+fn); if(f) src+=f+'\n'; }
const ctx={Math:Math,console:console,Number:Number};
vm.createContext(ctx); vm.runInContext(src+'\nthis.DIFF_CFG=DIFF_CFG;this.setDiff=function(d){currentDifficulty=d;};this.setStart=function(s){startStage=s;};this.setFromStart=function(b){fromStartRun=b;};',ctx);

/* ---------- 难度配置 ---------- */
const expect={hard:{factor:1,startOffset:50,warmup:20,coinRate:1},
  normal:{factor:3,startOffset:100,warmup:40,coinRate:0.5},
  easy:{factor:10,startOffset:200,warmup:80,coinRate:0.25}};
for(const k of Object.keys(expect)){
  const e=expect[k];
  ok(ctx.DIFF_CFG[k]&&e.factor===ctx.DIFF_CFG[k].factor,'难度'+k+' factor='+e.factor);
  ok(ctx.DIFF_CFG[k]&&e.startOffset===ctx.DIFF_CFG[k].startOffset,'难度'+k+' 起点回退='+e.startOffset);
  ok(ctx.DIFF_CFG[k]&&e.warmup===ctx.DIFF_CFG[k].warmup,'难度'+k+' 热身关数='+e.warmup);
  ok(ctx.DIFF_CFG[k]&&e.coinRate===ctx.DIFF_CFG[k].coinRate,'难度'+k+' 金币倍率='+e.coinRate);
}

/* ---------- 关卡放大映射 ---------- */
function setDiff(d){ ctx.setDiff(d); }
setDiff('hard');
for(const n of [1,50,101,300,1000]) ok(ctx.contentFromDisplay(n)===n,'困难第'+n+'关→内容'+n);
setDiff('normal');
[1,2,3,4,5,6,99,100].forEach(n=>ok(ctx.contentFromDisplay(n)===Math.ceil(n/3),'普通第'+n+'关→困难第'+Math.ceil(n/3)+'关'));
ok(ctx.contentFromDisplay(3)===1&&ctx.contentFromDisplay(4)===2,'普通3x-2..3x对应困难第x关');
setDiff('easy');
ok(ctx.contentFromDisplay(1010)===101,'简单1010关→困难101关(π/e门槛)');
ok(ctx.contentFromDisplay(1000)===100,'简单1000关仍不到三位数相乘(困难101)');
ok(ctx.contentFromDisplay(1011)===102,'简单1011关→困难102关');

/* ---------- 热身 ---------- */
setDiff('hard'); ctx.setFromStart(false); ctx.setStart(351);
ok(ctx.warmupStage(351)===Math.floor(370/20),'困难热身首关被压缩');
ok(ctx.warmupStage(370)===370,'困难热身末关恢复');
ok(ctx.warmupStage(371)===371,'困难热身结束后原样');
setDiff('normal'); ctx.setStart(401);
ok(ctx.warmupStage(401)===Math.floor(440/40),'普通热身首关压缩');
ok(ctx.warmupStage(440)===440,'普通热身末关恢复');
setDiff('easy'); ctx.setStart(801);
ok(ctx.warmupStage(801)===Math.floor(880/80),'简单热身首关压缩');
ok(ctx.warmupStage(880)===880,'简单热身末关恢复');
ctx.setFromStart(true);
ok(ctx.warmupStage(801)===801,'从头开始跳过热身压缩');

/* ---------- 金币倍率 ---------- */
const gh=ctx.calcCoinsEarned(300,1,'hard');
const gn=ctx.calcCoinsEarned(300,1,'normal');
const ge=ctx.calcCoinsEarned(300,1,'easy');
ok(gn===Math.round(gh*0.5),'普通金币=困难×0.5 ('+gn+')');
ok(ge===Math.round(gh*0.25),'简单金币=困难×0.25 ('+ge+')');
ok(gh>gn&&gn>ge,'金币困难>普通>简单');
ok(close(gh,Math.round(Math.max(300,21)*1)*4),'困难金币公式不变');

console.log('\n=== v2.2.0 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
