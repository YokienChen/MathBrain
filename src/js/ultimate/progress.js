/* ==================================================================
   v1.1.0 终极挑战（Ultimate）：无回血 · 敌方加成堆命 · 蓝条🧊破🔥
   ================================================================== */
const ULT_KEY='mathbrain_ultimate_v1';       // 存档：{stage,maxStage,lastPlayDay,save:{...}}
const ULT_MAX_LIFE=150000;                    // 血量上限（v1.1.3：10万→15万）
const ULT_BLUE_UNLOCK=71;                     // v1.1.3：蓝条从第71关开始累积（前70关直面火焰）
// v1.2.0：取消CD与金币，改为每天1次机会，北京时间凌晨3:00刷新
const ULT_DAILY=1;
function ultDayKey(now){ return last3am(now); }   // 当天3点时间戳=当天唯一key
const ultStageEl=document.getElementById('ultStage');
const ultHpFill=document.getElementById('ultHpFill');
const ultHpPct=document.getElementById('ultHpPct');
const ultBlueFill=document.getElementById('ultBlueFill');
const ultBluePct=document.getElementById('ultBluePct');
const ultProblemEl=document.getElementById('ultProblem');
const ultInputEl=document.getElementById('ultInput');
const ultBonusEl=document.getElementById('ultBonus');
const ultIceBtn=document.getElementById('ultIceBtn');
const ultIceCount=document.getElementById('ultIceCount');
const ultKeyboard=document.getElementById('ultKeyboard');
const ultScreen=document.getElementById('ultScreen');
const ultPausePanel=document.getElementById('ultPausePanel');
const ultSaveBtn=document.getElementById('ultSaveBtn');
const ultPauseBtn=document.getElementById('ultPauseBtn');
const ultBestLabel=document.getElementById('ultBestLabel');
const ultSeasonHome=document.getElementById('ultSeasonHome');
const ultAllyBonus=document.getElementById('ultAllyBonus');
const ultCatReduction=document.getElementById('ultCatReduction');
const ultYellowWrap=document.getElementById('ultYellowWrap');
const ultYellowFill=document.getElementById('ultYellowFill');
const ultYellowPct=document.getElementById('ultYellowPct');
const ultYellowBtn=document.getElementById('ultYellowBtn');
const ultYellowCount=document.getElementById('ultYellowCount');
const ultWinterFlash=document.getElementById('ultWinterFlash');

// v1.1.2：页面内提示/弹窗，替代 WebView 中失效的 alert/confirm
function ultToast(msg){
  let t=document.getElementById('ultToast');
  if(!t){ t=document.createElement('div'); t.id='ultToast'; t.className='ult-toast'; document.body.appendChild(t); }
  t.innerHTML=msg; t.style.display='block';
  clearTimeout(ultToast._t);
  ultToast._t=setTimeout(()=>{ t.style.display='none'; },2800);
}
function ultShowModal(title,msg,btns){
  const m=document.getElementById('ultModal');
  document.getElementById('ultModalTitle').textContent=title;
  document.getElementById('ultModalMsg').innerHTML=msg;
  const box=document.getElementById('ultModalBtns'); box.innerHTML='';
  btns.forEach(b=>{
    const el=document.createElement('button');
    el.className='ult-modal-btn'+(b.primary?' primary':'');
    el.innerHTML=b.label;
    el.addEventListener('click',()=>{ m.style.display='none'; b.fn(); });
    box.appendChild(el);
  });
  m.style.display='flex';
}

function ultLoad(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(ULT_KEY);
    if(!raw) raw=localStorage.getItem(ULT_KEY);
    const o=raw?JSON.parse(raw):null;
    if(o&&typeof o==='object'&&!Array.isArray(o)) return {stage:o.stage||0,maxStage:o.maxStage||0,lastPlayDay:o.lastPlayDay||0,save:o.save||null};
  }catch(e){}
  return {stage:0,maxStage:0,lastPlayDay:0,save:null};
}
function ultSave(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(ULT_KEY,s); }catch(e){}
  try{ localStorage.setItem(ULT_KEY,s); }catch(e){}
}
// v1.1.2：统一写入完整进度（答对/答错/保存退出共用），防止杀后台丢档
// v1.1.5：exitMode 标记离场方式——'active'(进行中) / 'paused'(暂停) / 'saved'(显式保存退出)
function ultWriteSave(s,exitMode){
  if(!s||!s.q) return;
  const meta=ultLoad();
  if(s.stage>meta.stage) meta.stage=s.stage;
  meta.save={stage:s.stage,hp:s.hp,ice:s.ice,blue:s.blue,q:{a:s.q.a,b:s.q.b,op:s.q.op,ans:String(s.q.ans),special:s.q.special,hideIdx:s.q.hideIdx,hidePos:s.q.hidePos,wholeHide:s.q.wholeHide,revealed:s.q.revealed},
    act:s.act,sklv:s.sklv,maxLife:s.maxLife,iceUsed:s.iceUsed,
    cloneUsed:s.cloneUsed,cloneAlive:s.cloneAlive,cloneLeft:s.cloneLeft,heroDead:s.heroDead,
    yellow:s.yellow,yellowCharges:s.yellowCharges,lockedQuestion:s.lockedQuestion,exitMode:exitMode||'active'};
  ultSave(meta);
}
// v1.1.5：启动时检查——未暂停、未显式保存就离开（=直接杀后台）视为放弃本次挑战：删档 + 消耗当日机会
let ultLastAbandonGain=null;
function ultCheckAbandon(){
  const meta=ultLoad();
  if(!meta.save||meta.save.exitMode!=='active') return false;
  const reached=meta.save.stage||0;
  if(reached>meta.maxStage) meta.maxStage=reached;
  ultLastAbandonGain=ultGrantRewards(reached,true);   // v2.0.0：弃权结算（<150关无水晶）
  meta.stage=0;
  meta.save=null;
  meta.lastPlayDay=ultDayKey();   // v1.2.0：弃权消耗当日机会；v2.0.0 仍消耗当日机会
  ultSave(meta);
  return true;
}
// v1.2.0：今日是否还有挑战机会（当日3点后算新的一天）
function ultCanPlay(now){
  if(typeof dbgUltUnlimited!=='undefined' && dbgUltUnlimited) return true;   // v2.2.6 调试：无限次数
  const meta=ultLoad();
  if(meta.save) return true;                    // 有存档=同一局续玩，不占新机会
  return meta.lastPlayDay!==ultDayKey(now);
}
function ultNextResetText(now){
  const d=new Date(now||Date.now()); d.setHours(3,0,0,0); if(d.getTime()<=(now||Date.now())) d.setDate(d.getDate()+1);
  const ms=d.getTime()-(now||Date.now());
  const h=Math.floor(ms/3600000),m=Math.floor((ms%3600000)/60000);
  return '距下次刷新还有 '+h+' 小时 '+m+' 分钟';
}
function ultRenderBest(){
  if(ultBestLabel) ultBestLabel.textContent='最高达到：第 '+ultLoad().maxStage+' 关';
  if(ultSeasonHome){
    const ids=activeSkillIds('ult');
    ultSeasonHome.textContent=ids.length?('生效技能：'+ids.map(id=>SKILL_MAP[id].name).join(' · ')):'未设置生效技能';
  }
}

/* ---------- 关卡数值公式（纯逻辑，便于验证） ---------- */
function ultAddLimit(k){                       // 加数/减数上限
  if(k<=100) return k;
  return 100*Math.pow(k-100,0.7);
}
function ultAddSubProb(k){                     // 101-149 出现加减法的概率(%)
  return 300-2*k;
}
function ultFactorCap(k){                      // 因数上限
  if(k<=149) return k-90;
  if(k<=499) return 0.033*Math.pow(k,1.5);
  if(k<=999) return 0.0015*k*k;
  if(k<=1999) return 0.0000015*k*k*k;
  return 3.75e-13*Math.pow(k,5);
}
function ultEnemyBonus(k){                     // 敌方加成百分比(%)
  if(k<=100) return k;
  if(k<=300) return 100*Math.pow(1.14,0.1*(k-100));
  return 141*Math.pow(k,0.4);
}
function ultIsSpecial(k){                      // 特殊关：100-299 的3倍数；300+ 的2倍数
  if(k>=100&&k<=299) return k%3===0;
  if(k>=300) return k%2===0;
  return false;
}
function ultBlueGain(t){                       // 蓝条积累百分比：t=本题用时(秒)
  if(t<5) return (8-t)*6.25;
  return 93.75/t;
}
/* v3.0.0：终极挑战可同时生效多个技能，判定统一走 ultHas / ultLv */
function ultHas(s,id){ return !!(s&&s.act&&s.act.indexOf(id)>=0); }
function ultLv(s,id){ return Math.max(1,Math.floor(Number(s&&s.sklv&&s.sklv[id])||1)); }
/* 凛冽寒风减敌方加成，悉心保养减每秒掉血，黄牌锁血 */
function ultEffectiveBonus(s){
  const base=ultEnemyBonus(s.stage);
  if(ultHas(s,'winter')) return base-winterIceReduce(ultLv(s,'winter'))*s.iceUsed;
  return base;
}
/* v4.5.2：同一道题出现超过 20 秒后，基础灼烧伤害按 10 秒一档 ×1.5 递增
   （21-30s ×1.5、31-40s ×2.25、41-50s ×3.375……依此类推），
   萌新真算不动时不会再"卡着又死不掉"；只放大基础灼烧，答错扣血不受影响 */
function ultBurnTimeMult(qAge){
  const t=Number(qAge)||0;
  if(t<=20) return 1;
  return Math.pow(1.5,Math.ceil((t-20)/10));
}
function ultCurrentDps(s){
  if(!s||s.lockedQuestion) return 0;
  const raw=5*(1+ultEffectiveBonus(s)/100);
  const qAge=(s.q&&s.q.qStart>0)?(Date.now()-s.q.qStart)/1000:0;
  const mult=ultBurnTimeMult(qAge);
  const reduce=ultHas(s,'summer')?summerReduce(ultLv(s,'summer')):0;
  return Math.max(0,raw*mult-reduce);
}
/* 克隆体与本体同时在场时，蓝条（及黄条）速率翻倍 */
function ultCloneBoost(s){
  return (s&&s.cloneAlive&&!s.heroDead&&s.hp>0)?2:1;
}
function ultMaxLife(s){ return s&&s.maxLife? s.maxLife:ULT_MAX_LIFE; }

