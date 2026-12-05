/* v2.2.3 缓冲带机制验证：仅简单/普通，心算+比大小 */
const fs=require('fs'),vm=require('vm');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* ---------- 版本号 ---------- */
ok(html.includes('<!-- MathBrain v2.2.5 -->'),'HTML顶部v2.2.5');
ok(/versionCode\s+47/.test(gradle),'Gradle versionCode47');
ok(/versionName\s+"2\.2\.5"/.test(gradle),'Gradle versionName2.2.5');
ok(java.includes('return "2.2.5";'),'Bridge version2.2.5');

/* ---------- 源码接入 ---------- */
ok(html.includes('function buildBandEnds'),'buildBandEnds 存在');
ok(html.includes('function bandBufferStage'),'bandBufferStage 存在');
ok(html.includes('const CALC_BAND_ENDS='),'CALC_BAND_ENDS 存在');
ok(html.includes('const COMPARE_BAND_ENDS='),'COMPARE_BAND_ENDS 存在');
ok(html.includes('dStage=bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS)'),'心算接入缓冲带');
ok(html.includes('dStage=bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS)'),'比大小接入缓冲带');
ok(html.includes("if(currentDifficulty==='hard') return contentStage;"),'困难模式不启用缓冲带');
ok(html.includes('Math.round((aW+bW)*0.15)'),'缓冲面积=(A+B)*0.15');

/* ---------- 抽取逻辑 ---------- */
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
const cfgBlock=js.match(/const DIFF_CFG=\{[\s\S]*?\n\};/);
ok(!!cfgBlock,'DIFF_CFG 表存在'); if(cfgBlock) src+=cfgBlock[0]+'\n';
['buildBandEnds','bandBufferStage','getRandomInt','difficultyCfg'].forEach(fn=>{
  const f=extractFn(js,fn); ok(!!f,'函数存在:'+fn); if(f) src+=f+'\n';
});
['CALC_BAND_ENDS','COMPARE_BAND_ENDS'].forEach(c=>{
  const t=extractConst(js,c); ok(!!t,'常量存在:'+c); if(t) src+=t+'\n';
});
src+='let currentDifficulty="hard";\n';
const ctx={Math:Math,console:console,Number:Number};
vm.createContext(ctx);
vm.runInContext(src+'\nthis.CALC=CALC_BAND_ENDS;this.COMPARE=COMPARE_BAND_ENDS;this.setDiff=function(d){currentDifficulty=d;};',ctx);

const factor={hard:1,normal:3,easy:10};
function draws(display,ends,n,diff){
  ctx.setDiff(diff);
  const base=Math.ceil(display/factor[diff]);
  const out=[];
  for(let i=0;i<n;i++) out.push(ctx.bandBufferStage(display,base,ends));
  return out;
}

/* ---------- 用户示例：简单模式 201-300 / 301-400，缓冲 286-315（中心 300） ---------- */
const easyMid=draws(300,ctx.CALC,600,'easy');
const aCnt=easyMid.filter(v=>v>=21&&v<=30).length;
const bCnt=easyMid.filter(v=>v>=31&&v<=40).length;
ok(aCnt+bCnt===600,'简单 300 关缓冲结果全部落在 A/B 区');
ok(aCnt>150&&bCnt>150,'简单 300 关 A/B 区各约 50%（A='+aCnt+' B='+bCnt+'）');
ok(Math.abs(bCnt/600-0.5)<0.12,'简单 300 关比例接近 50%（'+bCnt+'/600）');
ok(draws(285,ctx.CALC,60,'easy').every(v=>v===29),'简单 285 关仍在缓冲带外（固定 29）');
ok(draws(316,ctx.CALC,60,'easy').every(v=>v===32),'简单 316 关仍在缓冲带外（固定 32）');
const easyEdgeLo=draws(286,ctx.CALC,300,'easy');
const easyEdgeHi=draws(315,ctx.CALC,300,'easy');
ok(easyEdgeLo.some(v=>v>=31)&&easyEdgeHi.some(v=>v>=31),'缓冲带边界 286/315 已进入 B 区');
ok(easyEdgeLo.every(v=>v>=21&&v<=40)&&easyEdgeHi.every(v=>v>=21&&v<=40),'缓冲带边界 286/315 未越出 A/B 区');

/* ---------- 普通模式：factor=3，边界 90 → 缓冲 86-94 ---------- */
const normMid=draws(90,ctx.CALC,600,'normal');
ok(normMid.every(v=>v>=21&&v<=40),'普通 90 关缓冲结果落在 21-40');
ok(normMid.filter(v=>v>=21&&v<=30).length>150 && normMid.filter(v=>v>=31).length>150,'普通 90 关 A/B 各约 50%');
ok(draws(85,ctx.CALC,60,'normal').every(v=>v===29),'普通 85 关仍在缓冲带外（固定 29）');
ok(draws(95,ctx.CALC,60,'normal').every(v=>v===32),'普通 95 关仍在缓冲带外（固定 32）');

/* ---------- 困难模式：完全不启用 ---------- */
ok(draws(300,ctx.CALC,80,'hard').every(v=>v===300),'困难 300 关原样返回');
ok(draws(90,ctx.CALC,80,'hard').every(v=>v===90),'困难 90 关原样返回');

/* ---------- 比大小：CALC 与 COMPARE 两套分区 ---------- */
const cmpMid=draws(1000,ctx.COMPARE,600,'easy');
ok(cmpMid.every(v=>v>=91&&v<=129),'比大小简单 1000 关缓冲落在 91-129');
ok(cmpMid.filter(v=>v>=91&&v<=99).length>150 && cmpMid.filter(v=>v>=100).length>150,'比大小简单 1000 关 A/B 各约 50%');
ok(draws(1050,ctx.COMPARE,60,'easy').every(v=>v===105),'比大小简单 1050 关仍在缓冲带外');
const cmpNorm=draws(300,ctx.COMPARE,600,'normal');
ok(cmpNorm.every(v=>v>=91&&v<=129),'比大小普通 300 关缓冲落在 91-129');
ok(cmpNorm.filter(v=>v<=99).length>150 && cmpNorm.filter(v=>v>=100).length>150,'比大小普通 300 关 A/B 各约 50%');

/* ---------- 加减→乘法的 50/51 边界也缓冲 ---------- */
const calcSwitch=draws(510,ctx.CALC,600,'easy');
ok(calcSwitch.some(v=>v<=50)&&calcSwitch.some(v=>v>=51),'简单 510 关可出 41-50 加减或 51-60 乘法');
ok(calcSwitch.every(v=>v>=41&&v<=60),'简单 510 关缓冲未越出 41-60');

console.log('\n=== v2.2.3 结果 === 通过 '+pass+' / 失败 '+fail);
