/* v2.1.0 赛季 / 水晶 / 四技能验证 + 30级平衡测算 */
const fs=require('fs'),vm=require('vm');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
function close(a,b,tol){ return Math.abs(a-b)<=(tol||1e-6); }
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* ---------- 抽取纯函数 ---------- */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{') depth++; else if(src[i]==='}'){ depth--; if(depth===0){ i++; break; } } }
  return src.slice(m.index,i);
}
let src='';
const diffCfgBlock=js.match(/const DIFF_CFG=\{[\s\S]*?\n\};/);
ok(!!diffCfgBlock,'v2.2.0 DIFF_CFG 表存在'); if(diffCfgBlock) src+=diffCfgBlock[0]+'\n';
['const SEASON_KEY=\'mathbrain_season_v1\';','const ULT_MAX_LIFE=150000;'].forEach(p=>{ ok(js.includes(p),'常量存在:'+p); if(js.includes(p)) src+=p+'\n'; });
const seasonsBlock=js.match(/const SEASONS=\[[\s\S]*?\n\];/);
ok(!!seasonsBlock,'SEASONS 表存在'); if(seasonsBlock) src+=seasonsBlock[0]+'\n';
const fns=['seasonStartTs','seasonAt','seasonIdAt','seasonLoad','seasonSave','seasonCost',
  'springHpPct','summerReduce','autumnRate','winterBlueRate','winterIceReduce','seasonEffectText',
  'ultEnemyBonus','ultBlueGain','ultIsSpecial','ultEffectiveBonus','ultCurrentDps','ultMaxLife',
  'calcCoinsEarned','ultCoinReward','ultCrystalReward'];
for(const fn of fns){ const f=extractFn(js,fn); ok(!!f,'函数存在:'+fn); if(f) src+=f+'\n'; }
const store={};
const ctx={Math:Math,Date:Date,Number:Number,JSON:JSON,BigInt:BigInt,console:console,window:{},
  localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v);}}};
vm.createContext(ctx); vm.runInContext(src,ctx);

/* ---------- 1. 版本与 UI ---------- */
ok(html.includes('<!-- MathBrain v2.3.4 -->'),'HTML顶部v2.3.4');
ok(/versionCode\s+55/.test(gradle),'Gradle versionCode55');
ok(/versionName\s+"2\.3\.4"/.test(gradle),'Gradle versionName2.3.4');
ok(java.includes('return "2.3.4";'),'Bridge version2.3.4');
['crystalValue','ultSeasonHome','ultAllyBonus','ultCatReduction','ultYellowWrap',
 'ultYellowFill','ultYellowPct','ultYellowBtn','ultYellowCount','ultWinterFlash','seasonCard',
 'seasonUpgradeBtn','ultResultReward'].forEach(id=>ok(html.includes('id="'+id+'"'),'DOM#'+id));
ok(!html.includes('id="ultSeasonTag"')&&!html.includes('ultSeasonTagText'),'终极页左上角赛季标签已删除');
ok(html.includes('clamp(.9rem,3.2vw,1.6rem)')&&html.includes('white-space:normal;overflow-wrap:anywhere'),'v2.0.2 数字按视口缩放且可换行防穿模');
ok(html.includes('.ult-crab{flex:0 0 72px;}')&&html.includes('.crab-emoji-wrap{font-size:2.7rem;}'),'v2.0.2 手机端收紧勇士/螃蟹占位');
ok(html.includes('html{font-size:16px;-webkit-text-size-adjust:100%;text-size-adjust:100%;}'),'v2.1.0 锁定根字号防大字体撑爆');
ok(html.includes('white-space:nowrap;overflow:hidden;')&&html.includes('function fitProblemLine'),'v2.1.0 算式强制单行自适应');
ok(html.includes('fitProblemLine(problemText,12,currentMode')&&html.includes('fitProblemLine(ultProblemEl,10)'),'v2.1.0 三模式算式均接入单行缩放');
ok(html.includes('欢迎回来，先热身一下吧，已为你定制合适的难度'),'v2.1.0 首题猫咪欢迎语');
ok(html.includes('id="resultActions"')&&html.includes('},1000);'),'v2.1.0 结算按钮延迟1秒');
['强身健体','悉心保养','黄牌警告','凛冽寒风'].forEach(n=>ok(html.includes(n),'技能名:'+n));
['iconSpring','iconAutumn','iconWinter'].forEach(n=>ok(html.includes('id="'+n+'"'),'SVG图标:'+n));
ok(html.includes('crystalIcon'),'水晶SVG图标');
ok(html.includes('宠物 15 级')&&html.includes('petLevel>=15'),'15级解锁门槛');
ok(html.includes('rate=ultCurrentDps(ultState)'),'Guard心跳使用技能后掉血速率');
ok(html.includes("ultYellowPct.textContent='🔒'"),'黄条70关前显示解锁提示');
ok(html.includes('每天只有一次挑战机会'),'v1.2.1文案保留');

/* ---------- 2. 赛季边界 ---------- */
const T=(y,m,d,h,mi,s)=>new Date(y,m-1,d,h,mi,s||0).getTime();
ok(ctx.seasonIdAt(T(2026,3,1,2,59,59))==='2025-winter','3月1日3点前仍属冬季');
ok(ctx.seasonIdAt(T(2026,3,1,3,0,0))==='2026-spring','3月1日3点整进入春季');
ok(ctx.seasonIdAt(T(2026,6,1,2,59,59))==='2026-spring','6月1日3点前仍属春季');
ok(ctx.seasonIdAt(T(2026,6,1,3,0,0))==='2026-summer','6月1日3点整进入夏季');
ok(ctx.seasonIdAt(T(2026,9,1,3,0,0))==='2026-autumn','9月1日3点整进入秋季');
ok(ctx.seasonIdAt(T(2026,12,1,3,0,0))==='2026-winter','12月1日3点整进入冬季');
ok(ctx.seasonAt(T(2026,2,1,12,0,0)).name==='冬季'&&ctx.seasonAt(T(2026,2,1,12,0,0)).year===2025,'年初归属于上一年冬季');
// 赛季切换重置（含明年同技能）
ctx.seasonSave({id:'2025-winter',levels:{spring:30,summer:29,autumn:28,winter:27}});
let st=ctx.seasonLoad(T(2026,6,1,3,0,0));
ok(st.id==='2026-summer'&&st.levels.spring===1&&st.levels.summer===1&&st.levels.autumn===1&&st.levels.winter===1,'跨赛季全部技能重置为1');
ctx.seasonSave({id:'2025-winter',levels:{spring:30,summer:30,autumn:30,winter:30}});
st=ctx.seasonLoad(T(2026,12,1,3,0,0));
ok(st.id==='2026-winter'&&st.levels.winter===1,'明年同一冬季也从1级开始');

/* ---------- 3. 升级费用表 ---------- */
const expectGold=[20,40,60,80,100,130,160,190,220,250,300,350,400,450,500,550,600,650,700,750];
for(let L=1;L<=20;L++){
  const c=ctx.seasonCost(L), wantCrystal=L>=20?1:0;
  ok(c.gold===expectGold[L-1]&&c.crystal===wantCrystal,'费用L'+L+'='+expectGold[L-1]+'金'+wantCrystal+'水晶');
}
ok(ctx.seasonCost(21).gold===800&&ctx.seasonCost(21).crystal===1,'L21=800金1水晶');
ok(ctx.seasonCost(39).gold===1700&&ctx.seasonCost(39).crystal===1,'L39水晶仍为1');
ok(ctx.seasonCost(40).gold===1750&&ctx.seasonCost(40).crystal===2,'L40=1750金2水晶');
ok(ctx.seasonCost(59).crystal===2&&ctx.seasonCost(60).crystal===3,'L60水晶升为3');

/* ---------- 4. 四技能数值 ---------- */
ok(close(ctx.springHpPct(1),2.5)&&close(ctx.springHpPct(30),10)&&close(ctx.springHpPct(31),10.05),'强身健体平衡后 2.5→10.00→10.05');
ok(close(ctx.summerReduce(1),0.25)&&close(ctx.summerReduce(30),7.5)&&close(ctx.summerReduce(31),7.53),'悉心保养 0.25→7.50→7.53');
ok(close(ctx.autumnRate(1),6.2)&&close(ctx.autumnRate(30),50)&&close(ctx.autumnRate(31),50.25),'黄牌警告平衡后 6.20→50.00→50.25');
ok(close(ctx.winterBlueRate(1),4.1)&&close(ctx.winterBlueRate(30),7)&&close(ctx.winterBlueRate(31),7.03),'凛冽寒风蓝条 4.10→7.00→7.03');
ok(close(ctx.winterIceReduce(1),0.36)&&close(ctx.winterIceReduce(30),2.1)&&close(ctx.winterIceReduce(31),2.104),'凛冽寒风减加成 0.360→2.100→2.104');
// 用户举例：370关原+1501.4%，用40次冰（每次-2.1%）→+1417.4%
const base370=ctx.ultEnemyBonus(370);
ok(close(base370,1501.4,0.5),'370关原始加成≈1501.4%');
ok(close(base370-ctx.winterIceReduce(30)*40,1417.4,0.5),'40次冰后≈1417.4%（可降为负，不设限）');

/* ---------- 5. 终极挑战结算 ---------- */
ok(ctx.ultCrystalReward(149,false)===1&&ctx.ultCrystalReward(150,false)===1,'正常结算保底1水晶');
ok(ctx.ultCrystalReward(299,false)===1&&ctx.ultCrystalReward(300,false)===2,'正常结算300关得2水晶');
ok(ctx.ultCrystalReward(149,true)===0&&ctx.ultCrystalReward(150,true)===1,'弃权<150关无水晶，≥150照常');
ok(ctx.ultCrystalReward(320,true)===2,'弃权320关得2水晶');
ok(ctx.ultCoinReward(320)===Math.round(ctx.calcCoinsEarned(320,1)/3),'金币=普通模式算法÷3');
ok(html.includes('ultGrantRewards(reached,true)')&&html.includes('ultGrantRewards(st,true)')&&html.includes('ultGrantRewards(reached,false)'),'三条结算路径均接入奖励');

/* ---------- 6. 320关模拟（3.0~4.6秒/题，不触发鉴挂） ---------- */
function makeState(skill,level,startStage){
  const maxLife=150000*(skill==='spring'?(1+ctx.springHpPct(level)/100):1);
  return {stage:startStage||1,skill,skillLevel:level,maxLife,hp:maxLife,ice:0,blue:0,iceUsed:0,
    yellow:0,yellowCharges:0,lockedQuestion:false,q:{special:false,revealed:false},lockedUses:0};
}
function simulate(skill,level,maxStage,startStage){
  const s=makeState(skill,level,startStage);
  let baseDamage=0,actualDamage=0,minT=99;
  const stageLog=[];
  while(s.stage<=maxStage&&s.hp>0){
    const st=s.stage;
    s.q.special=ctx.ultIsSpecial(st); s.q.revealed=false;
    if(skill==='autumn'&&s.yellowCharges>0&&st>=70){ s.yellowCharges--; s.lockedQuestion=true; s.lockedUses++; }
    const t=3+((st*7)%5)*0.4; minT=Math.min(minT,t);
    const baseDps=5*(1+ctx.ultEnemyBonus(st)/100);
    const dmg=ctx.ultCurrentDps(s)*t;
    baseDamage+=baseDps*t; actualDamage+=dmg;
    stageLog.push({stage:st,base:baseDps*t,actual:dmg});
    s.hp-=dmg;
    if(s.hp<=0) break;
    const baseGain=ctx.ultBlueGain(t);
    const boost=skill==='winter'?1+ctx.winterBlueRate(level)/100:1;
    s.blue+=baseGain*boost;
    while(s.blue>=100){ s.blue-=100; s.ice++; }
    if(skill==='autumn'){ s.yellow+=baseGain*ctx.autumnRate(level)/100; while(s.yellow>=100){ s.yellow-=100; s.yellowCharges++; } }
    if(s.q.special&&s.ice>0){ s.ice--; s.q.revealed=true; if(skill==='winter') s.iceUsed++; }
    s.lockedQuestion=false; s.stage++;
  }
  return {s,baseDamage,actualDamage,minT,saved:baseDamage-actualDamage,stageLog};
}
const sims={};
['none','spring','summer','autumn','winter'].forEach(k=>{ sims[k]=simulate(k==='none'?null:k,k==='none'?0:30,320); });
ok(minT=sims.none.minT>=3,'模拟用时≥3秒/题（不会被鉴挂判为倍速）');
Object.keys(sims).forEach(k=>{ ok(sims[k].s.stage>320&&sims[k].s.hp>0,k+'技能30级打到320关仍存活'); });
ok(close(sims.spring.s.maxLife,165000,1e-6),'春季30级生命上限165000（+10%）');
ok(sims.summer.saved>0,'夏季30级减少总掉血');
ok(sims.autumn.s.lockedUses>0&&sims.autumn.saved>0,'秋季30级黄牌锁血生效');
ok(sims.winter.s.iceUsed>0&&sims.winter.saved>0,'冬季30级冰减加成生效');
ok(ctx.ultEffectiveBonus({stage:320,skill:'winter',skillLevel:30,iceUsed:sims.winter.s.iceUsed})<ctx.ultEnemyBonus(320),'冬季30级敌方加成被压低');

/* ---------- 7. 平衡测算输出 ---------- */
function pct(x){ return (x*100).toFixed(2)+'%'; }
console.log('\n=== 30级平衡测算：320关 / 3.0~4.6秒每题 / 无鉴挂风险 ===');
console.log('基础（无技能）总掉血: '+Math.round(sims.none.baseDamage));
console.log('春 强身健体: 生命上限 +'+ctx.springHpPct(30).toFixed(2)+'% → +'+Math.round(sims.spring.s.maxLife-150000)+' HP（约 '+pct(ctx.springHpPct(30)/100)+' 生存时间）');
['summer','autumn','winter'].forEach(k=>{
  const r=sims[k].saved/sims.none.baseDamage;
  const name={summer:'夏 悉心保养',autumn:'秋 黄牌警告',winter:'冬 凛冽寒风'}[k];
  console.log(name+': 相对基础少掉血 '+Math.round(sims[k].saved)+'（'+pct(r)+'），等效生存 +'+pct(sims[k].saved/(sims.none.baseDamage-sims[k].saved)));
});
console.log('秋 黄牌触发次数: '+sims.autumn.s.lockedUses+'；冬 用冰次数: '+sims.winter.s.iceUsed);
function lateStats(sim){
  let b=0,a=0;
  sim.stageLog.forEach(x=>{ if(x.stage>=300&&x.stage<=320){ b+=x.base; a+=x.actual; } });
  return {base:b,saved:b-a};
}
const lateBase=lateStats(sims.none);
console.log('--- 仅第300~320关（沿用同一局已攒的冰/黄牌） ---');
console.log('基础总掉血: '+Math.round(lateBase.base));
['summer','autumn','winter'].forEach(k=>{
  const r=lateStats(sims[k]).saved/lateBase.base;
  const name={summer:'夏',autumn:'秋',winter:'冬'}[k];
  console.log(name+': 少掉血 '+Math.round(lateStats(sims[k]).saved)+'（'+pct(r)+'）');
});

console.log('\n=== 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
