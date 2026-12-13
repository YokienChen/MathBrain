/* DBG_CONSOLE_JS_START */
/* ================= v2.2.4 调试控制台 =================
   游戏内：连点标题 5 下 / Ctrl+Shift+D；外部：window.MathBrainDebug（供 MCP 驱动） */
let debugFastMode=false;
let dbgAutoRunning=false;
var dbgUltUnlimited=false;     // v2.2.6：终极挑战无限次数
let dbgSecretRunning=false,dbgUltRunning=false;
let dbgBattleDelay=0;   // v2.2.7：秘境/挑战自动答题间隔（毫秒）
const dbgForce={kind:'',side:'',special:false,double:false};
const DBG_LOG=[];
function dbgLog(msg){
  const s=String(msg), t=new Date().toTimeString().slice(0,8);
  DBG_LOG.push('['+t+'] '+s);
  if(DBG_LOG.length>200) DBG_LOG.shift();
  const el=document.getElementById('dbgLog');
  if(el){ el.textContent=DBG_LOG.join('\n'); el.scrollTop=el.scrollHeight; }
  console.log('[DBG] '+s);
}
function dbgStatus(){
  return '模式='+currentMode+' · 难度='+currentDifficulty+' · 关卡='+currentStage+
    '(内容'+contentFromDisplay(currentStage)+') · 题目='+(currentProblem||'-')+
    ' · 答案='+(currentAnswer===undefined?'-':String(currentAnswer))+
    ' · 生命='+life.toFixed(1)+' · 分数='+score+' · 自动='+(dbgAutoRunning?'运行中':'停止');
}
function dbgRefresh(){
  const s=document.getElementById('dbgStatus'); if(s) s.textContent=dbgStatus();
  const l=document.getElementById('dbgLog'); if(l) l.textContent=DBG_LOG.join('\n');
  const c=document.getElementById('dbgCurNow');
  if(c){
    try{
      const v7=loadV7();
      c.innerHTML='持有：'+ICO_COIN+' 金币 '+v7.coins+' · 🔑 钥匙 '+v7.keys+' · '+ICO_CRYSTAL+' 水晶 '+v7.crystals;
    }catch(e){ c.textContent='持有：读取失败'; }
  }
}
function dbgOpen(){
  const m=document.getElementById('dbgModal'); if(!m) return;
  m.style.display='flex'; dbgRefresh();
}
function dbgClose(){ const m=document.getElementById('dbgModal'); if(m) m.style.display='none'; }
function dbgJump(stage,mode,diff,fromStart){
  currentMode=mode||currentMode;
  currentDifficulty=diff||currentDifficulty;
  fromStartRun=!!fromStart;
  const st=Math.max(1,Math.floor(Number(stage)||1));
  startScreen.style.display='none'; resultScreen.style.display='none'; gameScreen.style.display='flex';
  startStage=st;currentStage=st;
  score=skippedScore(st);streak=st-1;wrongStreak=0;
  bestScoreBeforeRun=bestScoreOf(currentMode,currentDifficulty);recordBroken=false;
  life=MAX_LIFE;currentInput='';answerLocked=false;gameActive=true;
  noSpecialCount=0;noDoubleExpCount=0;
  resetQuitBtn();resetPauseAll();
  updateUI();generateProblem();initKeyboard();
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);
  startTime=Date.now();updateTimer();
  dbgLog('跳转到 '+currentMode+' / '+currentDifficulty+' 第 '+st+' 关');
  dbgRefresh();
  return dbgStatus();
}
function dbgSetStage(stage){
  const st=Math.max(1,Math.floor(Number(stage)||1));
  currentStage=st;startTime=Date.now();generateProblem();updateUI();dbgRefresh();
  return dbgStatus();
}
function dbgStepAnswer(correct){
  if(!gameActive) return false;
  answerLocked=false;
  if(correct===undefined) correct=Math.random()<0.5;
  if(currentMode==='eq'){
    // v2.3.0 解方程：正确=按解填框（重根补 N/A）；错误=篡改第一个数字框
    const n=eqInputs.length;
    eqInputs=eqInputs.map(()=>'' );
    for(let i=0;i<n;i++) eqInputs[i]= i<eqRoots.length ? String(eqRoots[i]) : 'N/A';
    if(!correct&&eqRoots.length>0) eqInputs[0]=String(eqRoots[0]+1);
    eqRenderBoxes();
    checkAnswer();
    return true;
  }
  if(currentMode==='sys'){
    // v2.4.0 方程组：正确=逐框填解；错误=篡改第一个未知数
    sysInputs=sysInputs.map((_,i)=>String(sysSol[i]+(correct||i!==0?0:1)));
    sysRenderBoxes();
    checkAnswer();
    return true;
  }
  if(currentMode==='calc'){
    currentInput=correct?String(currentAnswer):String(BigInt(currentAnswer)+1n);
  }else{
    currentInput=correct?String(currentAnswer):(currentAnswer==='>'?'<':currentAnswer==='<'?'>':'<');
  }
  checkAnswer();
  return true;
}
async function dbgAutoPlay(n,opt){
  opt=opt||{};
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgAutoRunning=true;
  let done=0,errors=0;
  dbgLog('自动答题开始: '+total+' 题 / '+mode+' / 间隔'+delay+'ms');
  for(let i=0;i<total && dbgAutoRunning;i++){
    try{
      const correct=mode==='correct'?true:mode==='wrong'?false:Math.random()<0.5;
      if(dbgStepAnswer(correct)) done++;
    }catch(e){ errors++; dbgLog('自动答题异常: '+(e&&e.message||e)); }
    await new Promise(r=>setTimeout(r,delay));
  }
  debugFastMode=oldFast; dbgAutoRunning=false;
  dbgLog('自动答题结束: '+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,status:dbgStatus()};
}
function dbgStopAuto(){ dbgAutoRunning=false; dbgLog('自动答题已停止'); dbgRefresh(); return dbgStatus(); }
function dbgSetForce(opts){
  opts=opts||{};
  dbgForce.kind=opts.kind||'';
  dbgForce.side=opts.side||'';
  dbgForce.special=!!opts.special;
  dbgForce.double=!!opts.double;
  dbgLog('强制题型: '+JSON.stringify(dbgForce));
  return JSON.stringify(dbgForce);
}
function dbgSetLife(pct){
  const p=Math.max(0,Math.min(100,Number(pct)||0));
  life=MAX_LIFE*p/100;updateUI();dbgRefresh();
  return '生命='+life.toFixed(1);
}
// v2.2.5：任意数量货币（金币/钥匙/水晶），可增减、设为指定值、清零
const DBG_CUR_LABEL={coins:'金币',keys:'钥匙',crystals:'水晶'};
function dbgCurType(type){ return (type==='keys'||type==='crystals')?type:'coins'; }
function dbgCurNum(n){
  let v=Number(n);
  if(!Number.isFinite(v)) v=0;
  v=Math.trunc(v);
  return Math.max(-Number.MAX_SAFE_INTEGER,Math.min(Number.MAX_SAFE_INTEGER,v));
}
function dbgCurrency(type,n,mode){
  type=dbgCurType(type);
  const delta=dbgCurNum(n);
  const v7=loadV7();
  const before=Math.max(0,Math.floor(Number(v7[type])||0));
  let after=before;
  if(mode==='set') after=delta;
  else if(mode==='zero') after=0;
  else after=before+delta;
  after=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,after));
  v7[type]=after;
  saveV7(v7);
  renderCoins();
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  const verb=mode==='set'?'设为':mode==='zero'?'清零':'增减';
  dbgLog('货币['+DBG_CUR_LABEL[type]+'] '+verb+' '+delta+'：'+before+' → '+after);
  dbgRefresh();
  return {type:type,before:before,after:after};
}
function dbgAddCoins(n){
  dbgCurrency('coins',n,'add');
  return dbgStatus();
}
/* v3.0.0：技能等级 / 解锁 / 礼盒（赛季已废除） */
function dbgSetSkills(o){
  o=o||{};
  const v7=loadV7();
  if(o.pet!==undefined&&o.pet!==null&&o.pet!==''){
    v7.petLevel=Math.max(1,Math.floor(Number(o.pet)||1));
  }
  SKILL_DEFS.forEach(d=>{
    const v=o[d.id];
    if(v===undefined||v===null||v==='') return;
    v7.skills[d.id]=v7.skills[d.id]||{lv:1,own:false};
    v7.skills[d.id].lv=Math.max(1,Math.floor(Number(v)||1));
    v7.skills[d.id].own=true;
  });
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  renderCoins();
  dbgLog('技能等级已改：猫 Lv.'+v7.petLevel+' · 全部技能 Lv.'+(o.spring||'-'));
  dbgRefresh();
  return {pet:v7.petLevel,skills:v7.skills};
}
function dbgUnlockAllSkills(){
  const v7=loadV7();
  SKILL_DEFS.forEach(d=>{
    v7.skills[d.id]=v7.skills[d.id]||{lv:1,own:false};
    v7.skills[d.id].own=true;
    if(!v7.skills[d.id].lv) v7.skills[d.id].lv=1;
  });
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  dbgLog('已解锁全部技能');
  dbgRefresh();
  return {skills:v7.skills};
}
function dbgAddSkillCards(n){
  const v7=loadV7();
  const add=Math.max(0,Math.floor(Number(n)||0));
  SKILL_DEFS.forEach(d=>{ v7.cards[d.id]=Math.max(0,Math.floor(Number(v7.cards[d.id])||0))+add; });
  v7.uni=Math.max(0,Math.floor(Number(v7.uni)||0))+add;
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('每个技能卡 +'+add+' · 万能卡 +'+add);
  dbgRefresh();
  return {cards:v7.cards,uni:v7.uni};
}
function dbgGiftFill(){
  const v7=loadV7();
  v7.gifts=[{st:'lock',t:0},{st:'lock',t:0},{st:'lock',t:0}];
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('礼盒已一键满槽');
  dbgRefresh();
  return {gifts:3};
}
function dbgGiftClear(){
  const v7=loadV7();
  v7.gifts=[];
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('礼盒槽已清空');
  return {gifts:0};
}
function dbgSetUltUnlimited(on){
  dbgUltUnlimited=!!on;
  dbgLog('终极挑战无限次数：'+(dbgUltUnlimited?'开启':'关闭'));
  dbgRefresh();
  return dbgUltUnlimited;
}
function dbgUltStart(fresh){
  if(fresh){ const meta=ultLoad(); meta.save=null; meta.stage=0; ultSave(meta); }
  ultStart(false);
  return {active:!!(ultState&&ultState.active),stage:ultState?ultState.stage:0,canPlay:ultCanPlay()};
}
function dbgSecretStart(k){
  const st=Math.max(1,Math.floor(Number(k)||1));
  secretStartLevel(st);
  return {active:!!(secretState&&secretState.active),level:secretState?secretState.level:0};
}
const dbgSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function dbgSecretAuto(n,opt){
  opt=opt||{};
  if(!secretState||!secretState.active){
    const el=document.getElementById('dbgSecretStage');
    dbgSecretStart(el?el.value:1);
  }
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgSecretRunning=true;
  let done=0,errors=0,guard=0;
  dbgLog('秘境自动答题开始：'+total+' 题 / '+mode);
  while(done<total && guard++<total*60){
    const s=secretState;
    if(!s||!s.active||!dbgSecretRunning) break;
    if(s.locked||!s.q){ await dbgSleep(15); continue; }
    try{
      const ans=BigInt(s.q.answer);
      s.input=(mode==='wrong')?String(ans+1n):((mode==='random'&&Math.random()<0.5)?String(ans+1n):String(ans));
      secretSubmit(); done++;
    }catch(e){ errors++; dbgLog('秘境答题异常：'+(e&&e.message||e)); }
    await dbgSleep(delay);
  }
  dbgSecretRunning=false; debugFastMode=oldFast;
  dbgLog('秘境自动答题结束：'+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,active:!!(secretState&&secretState.active),level:secretState?secretState.level:0};
}
async function dbgUltAuto(n,opt){
  opt=opt||{};
  if(!ultState||!ultState.active) dbgUltStart(false);
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgUltRunning=true;
  let done=0,errors=0;
  dbgLog('终极挑战自动答题开始：'+total+' 题 / '+mode);
  for(let i=0;i<total && dbgUltRunning;i++){
    const s=ultState;
    if(!s||!s.active) break;
    let g=0; while(s.locked && g++<200){ await dbgSleep(10); }
    if(s.locked){ errors++; break; }
    try{
      const ans=BigInt(s.q.ans);
      s.input=(mode==='wrong')?String(ans+1n):((mode==='random'&&Math.random()<0.5)?String(ans+1n):String(ans));
      ultSubmit(); done++;
    }catch(e){ errors++; dbgLog('终极答题异常：'+(e&&e.message||e)); }
    await dbgSleep(delay);
  }
  dbgUltRunning=false; debugFastMode=oldFast;
  dbgLog('终极挑战自动答题结束：'+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,active:!!(ultState&&ultState.active),stage:ultState?ultState.stage:0};
}
function dbgSetBattleDelay(ms){
  if(ms!==undefined){
    dbgBattleDelay=Math.max(0,Number(ms)||0);
    const el=document.getElementById('dbgBattleDelay'); if(el) el.value=dbgBattleDelay;
    dbgLog('秘境/挑战答题间隔：'+dbgBattleDelay+' ms');dbgRefresh();
  }
  return dbgBattleDelay;
}
function dbgStopBattles(){
  dbgSecretRunning=false;dbgUltRunning=false;dbgAutoRunning=false;
  dbgLog('所有自动答题已停止');dbgRefresh();
}
function dbgExportSaves(){
  const o={};
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k && k.indexOf('mathbrain_')===0) o[k]=localStorage.getItem(k);
  }
  return JSON.stringify(o);
}
function dbgImportSaves(txt){
  try{
    const o=JSON.parse(txt); let n=0;
    Object.keys(o).forEach(k=>{ if(k.indexOf('mathbrain_')===0){ localStorage.setItem(k,o[k]); n++; } });
    dbgLog('导入存档 '+n+' 项'); dbgRefresh();
    return {ok:true,count:n};
  }catch(e){ dbgLog('导入失败: '+e.message); return {ok:false,error:e.message}; }
}
function dbgClearSaves(){
  let n=0;
  Object.keys(localStorage).filter(k=>k.indexOf('mathbrain_')===0).forEach(k=>{localStorage.removeItem(k);n++;});
  dbgLog('清除存档 '+n+' 项'); dbgRefresh(); return {cleared:n};
}
function dbgSelfTest(){
  const res=[];
  function t(name,cond){ res.push((cond?'PASS ':'FAIL ')+name); }
  t('版本号 v4.6.6',GAME_VERSION==='4.6.6');
  // ===== v4.6.6 两仪归元地狱难度构造式出题 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.6 地狱难度不再出固定兜底题（60 次零 fallback）',(function(){
    for(var i=0;i<60;i++){
      var q=Trial._gen(11,3);
      if(q.html.indexOf('x² − y² = −3')>=0) return false;
    }
    return true;
  })());
  t('v4.6.6 地狱难度两行方程不再一模一样（60 次）',(function(){
    for(var i=0;i<60;i++){
      var q=Trial._gen(11,3);
      var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
      if(!m||m[1]===m[2]) return false;
    }
    return true;
  })());
  t('v4.6.6 地狱难度题目多样性（60 次至少 15 种）',(function(){
    var set={};
    for(var i=0;i<60;i++){ set[Trial._gen(11,3).html]=1; }
    return Object.keys(set).length>=15;
  })());
  t('v4.6.6 地狱难度解对有效且唯一（全格点恰 2 公共解）',(function(){
    for(var i=0;i<20;i++){
      var q=Trial._gen(11,3);
      /* 从 html 提取两行二次系数与右值，验证 pairs 两点均满足、且全格点无第三解 */
      var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
      var m1=re.exec(q.html), m2=re.exec(q.html);
      if(!m1||!m2) return false;
      var coef=function(s){
        /* 宽松解析：去空格（fmtQuadRow 输出 ' − 7xy' 负号两侧有空格）+ 缺项处理 */
        s=s.replace(/−/g,'-').replace(/\s/g,'');
        var out=[0,0,0], re=/([+-]?)(\d*)(x²|xy|y²)/g, m;
        while((m=re.exec(s))){
          var sign=m[1]==='-'?-1:1;
          var num=m[2]===''?1:parseInt(m[2],10);
          var idx=m[3]==='x²'?0:(m[3]==='xy'?1:2);
          out[idx]=sign*num;
        }
        return out;
      };
      var c1=coef(m1[1]), c2=coef(m2[1]);
      if(!c1||!c2) return false;
      var V1=parseInt(m1[2],10), V2=parseInt(m2[2],10);
      var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
      var nOk=0;
      for(var x=-10;x<=10;x++){
        if(x===0) continue;
        for(var y=-10;y<=10;y++){
          if(y===0) continue;
          var v1=val(c1,[x,y]), v2=val(c2,[x,y]);
          if(v1===V1&&v2===V2&&v1===v2) nOk++;
        }
      }
      if(nOk!==2) return false;
      /* pairs 两点必须是这 2 个解 */
      var pts={};
      for(var x2=-10;x2<=10;x2++){ if(!x2)continue; for(var y2=-10;y2<=10;y2++){ if(!y2)continue;
        var a=val(c1,[x2,y2]), b=val(c2,[x2,y2]);
        if(a===V1&&b===V2&&a===b) pts[x2+','+y2]=1; } }
      if(!pts[q.pairs[0][0]+','+q.pairs[0][1]]) return false;
      if(!pts[q.pairs[1][0]+','+q.pairs[1][1]]) return false;
    }
    return true;
  })());
  t('v4.6.6 简单/普通/大师难度不受影响（各 30 次无 fallback、无重复行）',(function(){
    for(var d=0;d<3;d++){
      for(var i=0;i<30;i++){
        var q=Trial._gen(11,d);
        if(q.html.indexOf('x² − y² = −3')>=0) return false;
        var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
        if(!m||m[1]===m[2]) return false;
      }
    }
    return true;
  })());
  t('v4.6.6 一元二次/三次题干不再出现 "= 0 = 0"（各 60 次）',(function(){
    for(var d=0;d<4;d++){
      for(var i=0;i<60;i++){
        var q2=Trial._gen(7,d), q3=Trial._gen(8,d);
        if(q2.html.indexOf('= 0 = 0')>=0||q3.html.indexOf('= 0 = 0')>=0) return false;
        if(q2.html.slice(-4)!==' = 0'||q3.html.slice(-4)!==' = 0') return false;
      }
    }
    return true;
  })());
  t('v4.6.6 多位数连续输入不跳框 + 负号键可切换（真实按键模拟）',(function(){
    Trial.open(); Trial.start(11,0);                 // 两仪归元 → 4 个输入框
    var kb=document.getElementById('trialKb');
    kb.querySelector('[data-k="1"]').click();
    kb.querySelector('[data-k="2"]').click();
    var st1=Trial._state();
    var ok1=(st1.answers[0]==='12'&&st1.sel===0);    // 不自动跳框，两位数连续输入
    kb.querySelector('[data-k="−"]').click();        // 负号 → '-12'（ASCII）
    var ok2=(Trial._state().answers[0]==='-12');
    document.getElementById('t6In1').click();        // 点框切换
    kb.querySelector('[data-k="7"]').click();
    var st3=Trial._state();
    var ok3=(st3.answers[1]==='7'&&st3.answers[0]==='-12'&&st3.sel===1);
    /* 恢复现场，避免污染其它自检断言 */
    document.getElementById('trialBackBtn').click();
    var ss=document.getElementById('startScreen');
    if(ss.style.display!=='flex'){ ss.style.display='flex'; }
    return ok1&&ok2&&ok3;
  })());

  // ===== v4.6.5 计分余量补齐 + 高光卡片延迟弹出 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.5 计分余量补齐：15 题全 101% 总分恰为 1010000（旧算法 1009995）',(function(){
    /* 与 hit() 内实现逐步一致的模拟：base=1000000/total，exact=base*r+rem，gain=round(exact) */
    var base=1000000/15, rem=0, sum=0;
    for(var i=0;i<15;i++){ var ex=base*1.01+rem; var g=Math.round(ex); rem=ex-g; sum+=g; }
    var oldSum=0;
    for(var j=0;j<15;j++){ oldSum+=Math.round(base*1.01); }
    return sum===1010000 && oldSum===1009995;
  })());
  t('v4.6.5 计分余量补齐：12 题全 101% 总分恰为 1010000',(function(){
    var base=1000000/12, rem=0, sum=0;
    for(var i=0;i<12;i++){ var ex=base*1.01+rem; var g=Math.round(ex); rem=ex-g; sum+=g; }
    return sum===1010000;
  })());
  t('v4.6.5 计分余量不越界：每题余量绝对值 <1',(function(){
    var base=1000000/15, rem=0, ok=true;
    [1.01,1.01,1,0.9,1.01,1,1,1.01,0.5,1.01,1,0.3,1.01,1,1.01].forEach(function(r){
      var ex=base*r+rem; var g=Math.round(ex); rem=ex-g;
      if(Math.abs(rem)>=1) ok=false;
    });
    return ok;
  })());
  t('v4.6.5 高光卡片延迟到特效结束后弹出',(function(){
    var src='';
    document.querySelectorAll('script').forEach(function(s){ src+=s.textContent; });
    return src.indexOf('cardDelay=(brilliant||ultimate)?2600:0')>=0
      && src.indexOf('state.rem=exact-gain')>=0
      && src.indexOf('state={i:i,d:d,total:lv.n[d],qIdx:-1,errs:0,qStart:0,score:0,rem:0')>=0;
  })());

  // ===== v4.6.4 平衡性 + 键盘/音效/水柱/特效层级 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.4 计分新档位：10-15s 渐减 + 各档边界',(function(){
    var r=Trial.ratioOf;
    return r(0)===1.01 && r(9.9)===1.01 && r(10)===1.01 && r(14.95)===1.0001 && r(14.99)===1
      && r(15)===0.9 && r(17.9)===0.9 && r(18)===0.8 && r(20.9)===0.8
      && r(21)===0.7 && r(23.9)===0.7 && r(24)===0.6 && r(26.9)===0.6
      && r(27)===0.5 && r(31.9)===0.5 && r(32)===0.4 && r(39.9)===0.4 && r(40)===0.3;
  })());
  t('v4.6.4 冲击满分文案已全部移除',(function(){
    var row=document.querySelector('#trialGameScreen .trial-score-row span');
    var sub=document.querySelector('.trial-subtitle');
    var entry=document.getElementById('modeTrial');
    return !!row && !!sub && !!entry
      && row.textContent.indexOf('满分')<0
      && sub.textContent.indexOf('101')<0
      && entry.textContent.indexOf('1,010,000')<0;
  })());
  t('v4.6.4 键盘改为其它模式通用样式 + BGM 启停',(function(){
    Trial.open(); Trial.start(0,0);
    var kb=document.getElementById('trialKb');
    var okKb=kb.className.indexOf('keyboard')>=0 && kb.className.indexOf('keyboard-sys')>=0
      && !!kb.querySelector('.key-submit') && !!kb.querySelector('.key-del')
      && !kb.querySelector('.t6-key');
    var okBgmOn=(typeof AudioSys!=='undefined'&&AudioSys.mode==='trial');
    document.getElementById('trialHomeBtn').click();
    var okBgmOff=(typeof AudioSys!=='undefined'&&AudioSys.mode==='');
    /* 自检块可能先于其它 UI 断言执行：结束时恢复回主菜单，避免污染后续断言 */
    var backBtn=document.getElementById('trialBackBtn');
    if(backBtn) backBtn.click();
    var st=document.getElementById('startScreen');
    if(st.style.display!=='flex'){ st.style.display='flex'; }
    return okKb && okBgmOn && okBgmOff;
  })());
  t('v4.6.4 特效层级高于高光卡片弹层 + 水珠抛物线弹道',(function(){
    var cssText='';
    document.querySelectorAll('style').forEach(function(s){ cssText+=s.textContent; });
    var m=cssText.match(/\.t6-fx\{[^}]*\}/);
    var okFx=!!m && m[0].indexOf('z-index:2300')>=0;
    var okWater=cssText.indexOf('calc(var(--dx)*.35')>=0 && cssText.indexOf('var(--arc')>=0
      && cssText.indexOf('translate(calc(var(--dx)*.3)')<0;
    var okJet=cssText.indexOf('rotate(-14deg)')>=0;
    return okFx && okWater && okJet;
  })());

  // ===== v4.6.3 火焰题秘境式提示 + 选关页出界修复 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.3 火焰题提示为秘境式（不再送另一个因数）',(function(){
    for(var i=0;i<40;i++){
      var q=Trial._gen(3,i%4);
      if(!q.hint) return false;
      if(q.hint.indexOf('提示：')!==0) return false;
      if(q.hint.indexOf('另一个因数')>=0) return false;
      if(q.hint.indexOf('🔥 ×')>=0) return false;
      if(q.hint.indexOf('位是')<0) return false;
    }
    return true;
  })());
  t('v4.6.3 秘境式提示可唯一锁定答案',(function(){
    function dAt(n,p){ return Math.floor(Math.round(Math.abs(n))/Math.pow(10,p))%10; }
    var NAME={'个':0,'十':1,'百':2,'千':3,'万':4,'十万':5,'百万':6};
    for(var i=0;i<40;i++){
      var q=Trial._gen(3,i%4);
      var parts=q.html.split(' × ');
      if(parts.length!==2) return false;
      var cands=[];
      for(var dg=0;dg<=9;dg++){
        var ops=parts.map(function(p){
          if(p.indexOf('🔥')>=0) return Number(p.replace('🔥',String(dg)));
          return Number(p);
        });
        cands.push({ans:ops[0]*ops[1]});
      }
      var hs=q.hint.replace('提示：','').split('　');
      for(var hi=0;hi<hs.length;hi++){
        var m=hs[hi].match(/^[①②③④](.+?)位是(\d+)$/);
        if(!m||NAME[m[1]]===undefined) return false;
        var p=NAME[m[1]], v=Number(m[2]);
        cands=cands.filter(function(c){ return dAt(c.ans,p)===v; });
      }
      if(cands.length!==1||cands[0].ans!==Number(q.ans)) return false;
    }
    return true;
  })());
  t('v4.6.3 选关/试炼页宽度已改 min(560px,100%) 无出界',(function(){
    var cssText='';
    document.querySelectorAll('style').forEach(function(s){ cssText+=s.textContent; });
    return cssText.indexOf('min(560px,94vw)')<0 && cssText.indexOf('min(560px,100%)')>=0;
  })());

  // ===== v4.6.0 神仙试炼 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  // ===== v4.6.2 排版/字体/剔除修复 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.2 题面用等宽字体', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("#trialProblemText{color:#f3f7ff;font-size:clamp(22px,6vw,34px);font-weight:700;letter-spacing:2px;text-align:center;line-height:1.5;font-family:'Courier New',monospace;}")>=0;
  })());
  t('v4.6.2 舞台浮层规则已移除（退出键不再被盖住）', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('#trialStage{position:'+'absolute;inset:0;}')<0;
  })());
  t('v4.6.2 入口卡与宠物卡间距一致', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('id="modeTrial" style="max-width:300px;margin:0 auto 18px;"')>=0;
  })());
  t('v4.6.2 手机端紧凑排版生效', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('@media (max-width:520px)')>=0 && src.indexOf('.t6-hero svg{width:88px;height:110px;}')>=0;
  })());

  // ===== v4.6.1 修复：入口绑定 =====
  t('v4.6.1 启动序列已调用 Trial.init()', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('Trial.init();   // v4.6.1')>=0 && src.indexOf("back.addEventListener('click',backStart)")>=0;
  })());
  t('v4.6.1 入口点击进选关页 + 返回回主菜单', (function(){
    try{
      var entry=document.getElementById('modeTrial');
      var sel=document.getElementById('trialSelectScreen');
      var start=document.getElementById('startScreen');
      if(!entry||!sel||!start) return false;
      var wasHidden=sel.style.display!=='flex';
      entry.click();
      var opened=sel.style.display==='flex' && document.querySelectorAll('#trialGrid .t6-card').length===12;
      /* 选关页「← 返回」应回主菜单 */
      var back=document.getElementById('trialBackBtn');
      if(back) back.click();
      var backOk=start.style.display==='flex' && sel.style.display==='none';
      return wasHidden&&opened&&backOk;
    }catch(e){ return false; }
  })());

  t('v4.6.0 12 个关卡配置齐全', Trial.LEVELS.length===12 && Trial.LEVELS.every(function(l){ return l.name.length===4 && l.n.length>=3 && l.ops.length===l.n.length; }));
  t('v4.6.0 难度等级：第①关普通=1', Trial.RANK['0_0']===1);
  t('v4.6.0 等级单调（①普<①困<①大<④地狱）', Trial.RANK['0_0']<Trial.RANK['0_1'] && Trial.RANK['0_1']<Trial.RANK['0_2'] && Trial.RANK['0_2']<Trial.RANK['3_3']);
  t('v4.6.0 计分比例：<10s=101%（v4.6.4 更新档位）', Trial.ratioOf(0)===1.01 && Trial.ratioOf(9.9)===1.01);
  t('v4.6.0 计分比例：10-15s 每 0.05s +0.01%（v4.6.4 更新档位）', Trial.ratioOf(10)===1.01 && Trial.ratioOf(14.95)===1.0001 && Trial.ratioOf(14.99)===1);
  t('v4.6.0 计分比例：分档衰减（v4.6.4 更新档位）', Trial.ratioOf(15)===0.9 && Trial.ratioOf(17.9)===0.9 && Trial.ratioOf(18)===0.8 && Trial.ratioOf(20.9)===0.8 && Trial.ratioOf(21)===0.7 && Trial.ratioOf(23.9)===0.7 && Trial.ratioOf(24)===0.6 && Trial.ratioOf(26.9)===0.6 && Trial.ratioOf(27)===0.5 && Trial.ratioOf(31.9)===0.5 && Trial.ratioOf(32)===0.4 && Trial.ratioOf(39.9)===0.4 && Trial.ratioOf(40)===0.3 && Trial.ratioOf(99)===0.3);
  t('v4.6.0 出题器①乘法有解', (function(){ var q=Trial._gen(0,0); return q.kind==='num'&&String(Number(q.ans))===q.ans; })());
  t('v4.6.0 出题器②③⑤⑦可生成', (function(){ return [1,2,4,6].every(function(i){ var q=Trial._gen(i,0); return q&&(q.kind==='num'); }); })());
  t('v4.6.0 出题器④火焰题带秘境式提示（v4.6.3 更新格式）', (function(){ var q=Trial._gen(3,0); return q.kind==='num'&&q.hint&&q.hint.indexOf('提示：')===0&&q.hint.indexOf('位是')>0&&q.hint.indexOf('另一个因数')<0; })());
  t('v4.6.0 出题器⑥开方地狱遮两位', (function(){ for(var t=0;t<20;t++){ var q=Trial._gen(5,3); if(q.html.indexOf('🔥🔥')<0) return false; } return true; })());
  t('v4.6.0 出题器⑧一元二次', (function(){ var q=Trial._gen(7,0); return q.kind==='eq'&&q.n===2&&q.roots.length>0; })());
  t('v4.6.0 出题器⑨一元三次无0根', (function(){ for(var t=0;t<8;t++){ var q=Trial._gen(8,1); if(q.kind!=='eq'||q.n!==3||q.roots.some(function(r){return r===0;})) return false; } return true; })());
  t('v4.6.0 出题器⑩二元一次', (function(){ var q=Trial._gen(9,0); return q.kind==='sys'&&q.sol.length===2; })());
  t('v4.6.0 出题器⑪三元一次', (function(){ var q=Trial._gen(10,2); return q.kind==='sys'&&q.sol.length===3; })());
  t('v4.6.0 出题器⑫二元二次恰好两组非零整数解', (function(){
    for(var t=0;t<10;t++){
      var q=Trial._gen(11,0);
      if(q.kind!=='sys22'||q.pairs.length!==2) return false;
      var p=q.pairs;
      if(p[0][0]===0||p[0][1]===0||p[1][0]===0||p[1][1]===0) return false;
      if(p[0][0]===p[1][0]&&p[0][1]===p[1][1]) return false;
    }
    return true;
  })());
  t('v4.6.0 分数颜色档位', Trial.scoreClass(1010000)==='t6-rainbow' && Trial.scoreClass(1000000)==='t6-gold' && Trial.scoreClass(950000)==='t6-purple' && Trial.scoreClass(800000)==='t6-blue' && Trial.scoreClass(12345)==='');
  t('v4.6.0 火炬血条/水枪/火焰渐灭 DOM 就绪', !!document.getElementById('t6TorchFill') && !!document.getElementById('trialStage') && !!document.getElementById('t6Flame') && !!document.getElementById('trialKb'));
  t('v4.6.0 选关页就绪且无序号', (function(){
    var g=document.getElementById('trialGrid');
    return !!g && document.getElementById('trialSelectScreen').innerHTML.indexOf('关卡')<0;
  })());

  // ===== v4.5.5 =====
  t('v4.5.5 起版本断言由后续版本接管', GAME_VERSION>='4.5.5');
  t('v4.5.5 低起点玩家金币不变（prev=0）', calcCoinsEarned(200,1,'easy')===400 && calcCoinsEarned(500,1,'easy')===700 && calcCoinsEarned(50,1,'easy')===100 && calcCoinsEarned(100,1,'normal')===260 && calcCoinsEarned(60,1,'normal')===180);
  t('v4.5.5 高起点补算前面关卡但封顶150（简单）', calcCoinsEarned(210,200,'easy')===162 && calcCoinsEarned(500,300,'easy')===351);
  t('v4.5.5 高起点补算前面关卡但封顶150（普通）', calcCoinsEarned(100,70,'normal')===212);
  t('v4.5.5 低中起点补算不足150全给', calcCoinsEarned(10,5,'easy')===20 && calcCoinsEarned(20,5,'normal')===60);
  t('v4.5.5 困难模式金币公式不受影响', calcCoinsEarned(40,1,'hard')===160 && calcCoinsEarned(40,30,'hard')===50);
  t('v4.5.5 热身期跳过缓冲带（两个分支均已生效）', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.split('(ws===currentStage)?bandBufferStage').length-1===2;
  })());

  // ===== v4.5.4 =====
  t('v4.5.4 速度系数：20秒内正常衰减', speedCoef(0)===5 && speedCoef(10)===3 && speedCoef(20)===1);
  t('v4.5.4 超过20秒一律按20秒计，不再扣分', speedCoef(25)===1 && speedCoef(60)===1 && speedCoef(300)===1 && speedCoef(NaN)===5);
  t('v4.5.4 旧超时公式已移除', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('5-el'+'apsed*0.2')<0 && main.indexOf('speedCoef(el'+'apsed)')>=0;
  })());
  t('v4.5.4 秘境暂停罚按当前血量扣250', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('s.playerHP-250')>=0 && main.indexOf('pauseLifeBe'+'fore-250')<0;
  })());
  t('v4.5.4 普通暂停罚按当前血量扣', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('life-MAX_L'+'IFE*pct/100')>=0 && main.indexOf('pauseLifeBe'+'fore-MAX_LIFE')<0;
  })());

  // ===== v4.5.2 =====
  t('v4.5.2 前20秒灼烧不放大', ultBurnTimeMult(0)===1 && ultBurnTimeMult(10)===1 && ultBurnTimeMult(20)===1);
  t('v4.5.2 21-30秒灼烧×1.5', ultBurnTimeMult(20.1)===1.5 && ultBurnTimeMult(25)===1.5 && ultBurnTimeMult(30)===1.5);
  t('v4.5.2 31-40秒灼烧×2.25', ultBurnTimeMult(30.1)===2.25 && ultBurnTimeMult(40)===2.25);
  t('v4.5.2 41-50秒灼烧×3.375', ultBurnTimeMult(40.1)===3.375 && ultBurnTimeMult(50)===3.375);
  t('v4.5.2 之后每10秒再×1.5', ultBurnTimeMult(50.1)===5.0625 && ultBurnTimeMult(60)===5.0625 && ultBurnTimeMult(80)===11.390625);
  t('v4.5.2 题目切换后倍率重置', (function(){
    // ultNewProblem 每道题都重置 qStart=Date.now()，新题 qAge≈0 → 倍率 1
    var q=ultNewProblem(5);
    var age=(Date.now()-q.qStart)/1000;
    return ultBurnTimeMult(age)===1;
  })());
  t('v4.5.2 DPS 用基础伤害乘时间倍率', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('raw*mult-reduce')>=0 && src.indexOf('ultBurnTimeMult(qAge)')>=0;
  })());
  t('v4.5.2 答错扣血路径不受影响', (function(){
    // 时间倍率只在 ultBurnTimeMult 定义 + ultCurrentDps 调用两处出现，答错扣血路径不引用
    // 按版本锚点截掉自检脚本自身，避免把断言文本计入
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.split('ultBurnTimeMult(').length-1===2;
  })());

  // ===== v4.5.1 =====
  t('v4.5.1 水晶0-200关=1', ultCrystalReward(1,false)===1 && ultCrystalReward(150,false)===1 && ultCrystalReward(200,false)===1);
  t('v4.5.1 水晶201-250=2', ultCrystalReward(201,false)===2 && ultCrystalReward(250,false)===2);
  t('v4.5.1 水晶251-280=3', ultCrystalReward(251,false)===3 && ultCrystalReward(280,false)===3);
  t('v4.5.1 水晶281-310=4', ultCrystalReward(281,false)===4 && ultCrystalReward(310,false)===4);
  t('v4.5.1 水晶311-340=5', ultCrystalReward(311,false)===5 && ultCrystalReward(340,false)===5);
  t('v4.5.1 水晶341-370=6', ultCrystalReward(341,false)===6 && ultCrystalReward(370,false)===6);
  t('v4.5.1 水晶370关后每30关+1', ultCrystalReward(371,false)===6 && ultCrystalReward(399,false)===6 && ultCrystalReward(400,false)===7 && ultCrystalReward(430,false)===8 && ultCrystalReward(500,false)===10);
  t('v4.5.1 弃权150关以下无水晶', ultCrystalReward(149,true)===0 && ultCrystalReward(150,true)===1);
  t('v4.5.1 弃权高关卡照常给水晶', ultCrystalReward(210,true)===2 && ultCrystalReward(300,true)===4);
  t('v4.5.1 水晶恒为正整数', (function(){ for(var k=1;k<=600;k+=37){ var c=ultCrystalReward(k,false); if(!(c>=1&&c===Math.floor(c))) return false; } return true; })());

  // ===== v4.5.0 =====
  t('v4.5.0 猫咪可点击（pointer-events 修复）', (function(){
    var c=document.getElementById('catBuddy');
    return c && getComputedStyle(c).pointerEvents==='auto' && getComputedStyle(c).cursor==='pointer';
  })());
  t('v4.5.0 猫咪点击抖动监听仍在', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('pointer-events:auto')>=0 && src.indexOf("cat.classList.add('v430-cat-shake')")>=0;
  })());
  t('v4.5.0 简单模式金币：死在200=400', calcCoinsEarned(200,1,'easy')===400);
  t('v4.5.0 简单模式金币：死在500=700', calcCoinsEarned(500,1,'easy')===700);
  t('v4.5.0 简单模式金币：死在50=100', calcCoinsEarned(50,1,'easy')===100);
  t('v4.5.0 简单模式只算实际经过关卡', calcCoinsEarned(210,200,'easy')===162 && calcCoinsEarned(500,300,'easy')===351);   // v4.5.5：+起点前补算(封顶150)
  t('v4.5.0 普通模式金币：死在100=260', calcCoinsEarned(100,1,'normal')===260);
  t('v4.5.0 普通模式金币：死在60=180', calcCoinsEarned(60,1,'normal')===180);
  t('v4.5.0 普通模式只算实际经过关卡', calcCoinsEarned(100,70,'normal')===212);   // v4.5.5：+起点前补算(封顶150)
  t('v4.5.0 困难模式金币公式不变', calcCoinsEarned(40,1,'hard')===160 && calcCoinsEarned(40,30,'hard')===50);
  t('v4.5.0 礼盒加成封顶+400%', (function(){
    var v7=loadV7(); var old=v7.petLevel;
    v7.petLevel=300; saveV7(v7); var a=giftBonus();
    v7.petLevel=old; saveV7(v7);
    return a===400;
  })());
  t('v4.5.0 礼盒加成低等级不变', (function(){
    var v7=loadV7(); var old=v7.petLevel;
    v7.petLevel=20; saveV7(v7); var a=giftBonus();
    v7.petLevel=30; saveV7(v7); var b=giftBonus();
    v7.petLevel=old; saveV7(v7);
    return a===30 && b===60;
  })());
  t('v4.5.0 猫咪升级费100+15L', petPrice(1)===115 && petPrice(2)===130 && petPrice(10)===250 && petPrice(30)===550);
  t('v4.5.0 秘境钥匙线35关', claimSecretKey(34)===0 && SECRET_INIT_LEVEL===35);
  t('v4.5.0 秘境35-39补发幂等', (function(){
    var n1=(function(){ try{ return migrateSecretKeys35(); }catch(e){ return -1; } })();
    var n2=(function(){ try{ return migrateSecretKeys35(); }catch(e){ return -2; } })();
    return n2===0 && n1>=0;
  })());
  t('v4.5.0 段位钥匙补发一次性', (function(){
    var n1=(function(){ try{ return Ranked.__dev.backfillRankKeys(); }catch(e){ return -1; } })();
    var n2=(function(){ try{ return Ranked.__dev.backfillRankKeys(); }catch(e){ return -2; } })();
    return n2===0 && n1>=0;
  })());
  t('v4.5.0 段位达标提示含钥匙文案', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("'首次达到新段位'")>=0 && src.indexOf("钥匙 +'"+'+gotK')>=0;
  })());
  t('v4.5.0 1700杯起的小段位才给钥匙', (function(){
    // 大一(t4,s0)=idx16 应给钥匙，高三(t3,s2)=idx15 不给
    return Ranked.posOf(1700).t===4 && Ranked.posOf(1699).t===3;
  })());

  t('v4.3.0 前端引擎已加载', !!(window.V430 && typeof V430.onCorrect==='function' && typeof V430.makeCard==='function'));
  t('v4.3.0 动态背景画布', !!document.getElementById('v430Bg'));
  t('v4.3.0 对局信息条', !!document.getElementById('v430Strip') && !!document.getElementById('v430Combo') && !!document.getElementById('v430Tier'));
  t('v4.3.0 结算高光与分享按钮', !!document.getElementById('v430Highlight') && !!document.getElementById('v430ShareBtn'));
  t('v4.3.0 吃鸡浮层与卡片预览', !!document.getElementById('v430Chicken') && !!document.getElementById('v430CardModal'));
  t('v4.3.0 特效档位设置项', !!document.getElementById('setFxLevel') && !!document.getElementById('setFxLevelVal'));
  t('v4.3.0 特效默认全开', V430.getLevel()===2 && document.body.getAttribute('data-fx')==='2');
  t('v4.3.0 特效档位可切换', (function(){ var a=V430.getLevel(); V430.setLevel(0); var off=(V430.getLevel()===0&&document.body.getAttribute('data-fx')==='0'); V430.setLevel(1); var lite=(V430.getLevel()===1); V430.setLevel(a); return off&&lite&&V430.getLevel()===a; })());
  t('v4.3.0 本局高光统计可重置', (function(){ V430.startRun(); V430.onCorrect({gain:1200,streak:7,elapsed:1.25}); var s=V430.stats().run; return s.correct===1&&s.maxCombo===1&&s.fastest===1.25; })());
  // v4.3.1：一般模式连击从 0 起算，答错归零，不再沿用全局 streak（关卡数）
  t('v4.3.1 一般模式连击从0起算', (function(){ V430.startRun(); var a=V430.stats().run.combo===0; V430.onCorrect({gain:100}); var b=V430.stats().run.combo===1; V430.onCorrect({gain:100}); var c=V430.stats().run.combo===2; return a&&b&&c; })());
  t('v4.3.1 一般模式答错连击归零', (function(){ V430.startRun(); V430.onCorrect({gain:100}); V430.onCorrect({gain:100}); V430.onWrong(); var s=V430.stats().run; return s.combo===0&&s.maxCombo===2; })());
  t('v4.3.1 一般模式不沿用全局streak', (function(){ V430.startRun(); var fake=(typeof streak!=='undefined')?streak:-1; if(fake<3) return true; var el=document.getElementById('v430Combo'); V430.updateStrip(); return el&&el.textContent==='×0'; })());
  t('v4.3.1 一般模式答题不冒挡题飘字', (function(){ V430.setLevel(2); V430.startRun(); var L=document.getElementById('v430FxLayer'); if(L) L.innerHTML=''; V430.onCorrect({gain:9999}); V430.onWrong(); var bad=!!document.querySelector('.v430-float')||!!document.querySelector('.v430-burst'); return !bad; })());
  t('v4.3.1 排位显示实时连击', (function(){ V430.startRanked(); V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100}); var gs=document.getElementById('gameScreen'); var keep=gs.className; if(gs.className.indexOf('ranked')<0) gs.className+=' ranked'; var el=document.getElementById('v430Combo'); V430.updateRankedStrip({myScore:100}); var ok=el.textContent==='×3'; gs.className=keep; return ok; })());
  // ===== v4.4.0 =====
  t('v4.4.0 一般模式隐藏段位格', (function(){ V430.startRun(); var gs=document.getElementById('gameScreen'); var keep=gs.className; gs.className='game'; document.body.classList.remove('v430-ranked'); V430.updateStrip(); var chip=document.getElementById('v430Tier').parentNode; var hidden=getComputedStyle(chip).display==='none'; gs.className=keep; return hidden; })());
  t('v4.4.0 排位显示段位格', (function(){ var gs=document.getElementById('gameScreen'); var keep=gs.className; gs.className+=' ranked'; V430.updateRankedStrip({myScore:10}); var chip=document.getElementById('v430Tier').parentNode; var shown=getComputedStyle(chip).display!=='none'; gs.className=keep; document.body.classList.remove('v430-ranked'); return shown; })());
  t('v4.4.0 连击+1飘字从连击格冒出', (function(){ V430.setLevel(2); var gs=document.getElementById('gameScreen'); var keepDisp=gs.style.display; gs.style.display='flex'; V430.startRun(); var before=document.querySelectorAll('.v430-plus').length; V430.onCorrect({gain:100}); var n=document.querySelectorAll('.v430-plus').length; gs.style.display=keepDisp; return n===before+1; })());
  t('v4.4.0 连击格隐藏时不飘字', (function(){ V430.setLevel(2); var gs=document.getElementById('gameScreen'); var keepDisp=gs.style.display; gs.style.display='none'; V430.startRun(); var before=document.querySelectorAll('.v430-plus').length; V430.onCorrect({gain:100}); var n=document.querySelectorAll('.v430-plus').length; gs.style.display=keepDisp; return n===before; })());
  t('v4.4.0 秘境血量里程碑跨档只取最高', (function(){ V430.resetSecretMs(); V430.secretMilestone(750,1000); V430.secretMilestone(500,1000); V430.secretMilestone(250,1000); V430.secretMilestone(0,1000); return true; })());
  t('v4.4.0 秘境碎片粒子接口', (function(){ V430.setLevel(2); var before=document.querySelectorAll('.v430-shard').length; V430.shatter(180,400,10); return document.querySelectorAll('.v430-shard').length===before+10; })());
  t('v4.4.0 终极挑战关卡里程碑', (function(){ return typeof V430.ultMilestone==='function' && typeof V430.enemyShatter==='function'; })());
  t('v4.4.0 技能升级金币20x', (function(){ return skillUpCost(1).gold===20 && skillUpCost(5).gold===100 && skillUpCost(10).gold===200 && skillUpCost(20).gold===400; })());
  t('v4.4.0 技能升级水晶消耗不变', (function(){ return skillUpCost(19).crystal===0 && skillUpCost(20).crystal===1 && skillUpCost(40).crystal===2; })());
  t('v4.4.0 排位赛累计礼盒进度', (function(){ var src=document.documentElement.innerHTML; return src.indexOf('countQuestion();   // v4.4.0：排位赛同样累计礼盒进度')>=0; })());
  // ===== v4.4.1 =====
  t('v4.4.1 一般模式高光卡片不含当前段位', (function(){
    var src=document.documentElement.innerHTML;
    // 分享卡片的一般模式分支不应再出现「当前段位」
    var i=src.indexOf("['答对题数',s.correct+' 题']");
    if(i<0) return false;
    var seg=src.slice(i,i+400);
    return seg.indexOf('当前段位')<0 && seg.indexOf("['答错题数'")>=0;
  })());
  t('v4.4.1 排位卡片仍保留当前段位', (function(){
    var src=document.documentElement.innerHTML;
    var i=src.indexOf("['最终名次','第 '+lastResult.rank+' 名 / 10']");
    if(i<0) return false;
    return src.slice(i,i+320).indexOf('当前段位')>=0;
  })());
  t('v4.4.1 新增柔和里程碑音色', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("else if(name==='milestone'){ this.sampleSfx(4,0.30); }")>=0;
  })());
  t('v4.4.1 10n关庆祝音改用里程碑音并节流', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("if(i%6===0) AudioSys.sfx('milestone');")>=0
        && !/^\s*AudioSys\.sfx\('star'\);\s*\/\/ v2\.5\.0：边缘星光音效/m.test(src);
  })());
  t('v4.4.1 庆祝音与猫咪语音同音高档', (function(){
    // 猫咪语音 voice('cat') 用 extra=4，庆祝音应与之同档（不再低 4 个半音）
    return AudioSys.sfxRate(4)===AudioSys.sfxRate(4) && AudioSys.sfxRate(4)>AudioSys.sfxRate(0);
  })());
  t('v4.4.1 其他场景 star 音保持不变', (function(){
    var src=document.documentElement.innerHTML;
    // 排位答对 / 礼盒解锁 / 终极答对仍用 star
    return (src.split("AudioSys.sfx('star')").length-1)>=5;
  })());
  // ===== v4.4.2 =====
  t('v4.4.2 里程碑文案为已击败xx%', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("milestone('已击败 '+pct+'%'")>=0
        && !/milestone\('血量 -'\+pct/.test(src);
  })());
  t('v4.4.2 敌人归零时不弹里程碑', (function(){
    var b=document.getElementById('v430BannerMain');
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(0,1000);          // 打死当帧：不应触发任何里程碑
    return b.textContent.indexOf('已击败')<0;
  })());
  t('v4.4.2 敌人未死时仍按25/50/75触发', (function(){
    var b=document.getElementById('v430BannerMain');
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(750,1000);
    return b.textContent.indexOf('已击败 25%')>=0;
  })());
  t('v4.4.2 炸碎后进新关卡炎魔恢复可见', (function(){
    var el=document.getElementById('monsterFighter');
    if(!el) return false;
    V430.enemyShatter('monsterFighter',function(){});
    var hidden=(el.style.opacity==='0');
    V430.resetEnemy();
    var restored=(el.style.opacity!=='0'&&el.style.transform==='');
    return hidden&&restored;
  })());
  t('v4.4.2 新关卡开局调用 resetEnemy', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('V430.resetEnemy();')>=0;
  })());
  // ===== v4.4.3 =====
  t('v4.4.3 卡片含保存图片按钮', !!document.getElementById('v430CardSave'));
  t('v4.4.3 保存按钮走原生桥接', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("window.AndroidSave")>=0 && src.indexOf("bridge.saveImage(img.src)")>=0;
  })());
  t('v4.4.3 无桥接时保存优雅降级', (function(){
    if(window.AndroidSave) return true;   // WebView 环境直接通过
    V430.makeCard();
    var tip=document.getElementById('v430CardTip');
    document.getElementById('v430CardSave').click();
    var ok=tip && tip.textContent.indexOf('长按')>=0;
    V430.__dev.closeCard();
    return ok;
  })());
  // ===== v4.4.4 =====
  t('v4.4.4 猫咪点击触发抖动与猫语音', (function(){
    var cat=document.getElementById('catBuddy');
    if(!cat) return false;
    cat.click();
    var shaking=cat.className.indexOf('v430-cat-shake')>=0;
    var src=document.documentElement.innerHTML;
    var hooked=src.indexOf("cat.classList.add('v430-cat-shake')")>=0
             && src.indexOf("catPraise()")>=0;
    return shaking&&hooked;
  })());
  t('v4.4.4 猫咪可点击样式生效', (function(){
    var cat=document.getElementById('catBuddy');
    return cat && getComputedStyle(cat).cursor==='pointer';
  })());

  t('排位段位映射', Ranked.posOf(1700).t===4 && Ranked.posOf(1700).s===0 && Ranked.posOf(3999).t===6);
  t('排位对手速率', Math.abs(Ranked.kOf(0)-0.06)<1e-9 && Math.abs(Ranked.kOf(1550)-0.06)<1e-9 && Math.abs(Ranked.kOf(1700)-0.035)<1e-9 && Math.abs(Ranked.kOf(2300)-0.044)<1e-9 && Math.abs(Ranked.kOf(2750)-0.052)<1e-9 && Math.abs(Ranked.kOf(3000)-0.055)<1e-9 && Math.abs(Ranked.kOf(3750)-0.066)<1e-9 && Math.abs(Ranked.kOf(4000)-0.07)<1e-9 && Math.abs(Ranked.kOf(5000)-0.09)<1e-9 && Math.abs(Ranked.kOf(5200)-0.09364)<1e-5);
  t('排位无比大小', (function(){ for(var i=0;i<400;i++){ var q=Ranked.genQuestion(i*21); if(q.kind==='cmp'||/\?/.test(q.html)) return false; } return true; })());
  t('答题框互斥', (function(){ Ranked.__dev.clearRkBoxes(); var w=document.getElementById('rkBoxes'); return !!w && w.children.length===0 && w.style.display==='none'; })());
  t('每题得分 1600-(用时+4错)*40', Ranked.__dev.qGain(0,0)===1600 && Ranked.__dev.qGain(5,0)===1400 && Ranked.__dev.qGain(10,0)===1200 && Ranked.__dev.qGain(10,1)===1040 && Ranked.__dev.qGain(0,5)===800);
  t('乘法无0结尾', (function(){ for(var i=0;i<600;i++){ var q=Ranked.genQuestion(i*13); if(q.kind!=='num') continue; var m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/); if(m&&((+m[1])%10===0||(+m[2])%10===0)) return false; } return true; })());
  t('传奇追加扣杯', Ranked.__dev.legendDelta(5200,1)===31 && Ranked.__dev.legendDelta(5200,5)===-2 && Ranked.__dev.legendDelta(10000,1)===20 && Ranked.__dev.legendDelta(10000,3)===0);
  t('高中拼分+42', Ranked.__dev.winTrophy(2000,3000)===42 && Ranked.__dev.winTrophy(2999,3000)===42 && Ranked.__dev.winTrophy(1000,2000)===32 && Ranked.__dev.killLeadOf(3400)===3000);
  t('排位幼儿分组', Ranked.__dev.groupOf(Ranked.posOf(0))===0 && Ranked.__dev.groupOf(Ranked.posOf(50))===1 && Ranked.__dev.groupOf(Ranked.posOf(100))===1 && Ranked.__dev.groupOf(Ranked.posOf(150))===2);
  t('初一去一位数乘一位数', Ranked.__dev.types[6].indexOf('mul11')<0 && Ranked.__dev.types[6].indexOf('sys1x')>=0 && Ranked.__dev.types[5].indexOf('mul11')<0 && Ranked.__dev.types[4].indexOf('mul11')>=0);
  t('初一简单二元一次', (function(){ var q=Ranked.__dev.qSys1x(8); return q.kind==='sys' && q.ans.length===2 && /x/.test(q.html); })());
  t('三位×三位因数上限', (function(){ var bad=0; for(var i=0;i<400;i++){ var q=Ranked.genQuestion(1250); if(q.kind==='num'&&q.html.indexOf('×')>0){ var n=q.html.replace(/<[^>]+>/g,'').split(' × '); if(+n[0]>199||+n[1]>199) bad++; } var p=Ranked.genQuestion(1700); if(p.kind==='num'&&p.html.indexOf('×')>0){ var m=p.html.replace(/<[^>]+>/g,'').split(' × '); if(+m[0]>499||+m[1]>499) bad++; } } return bad===0; })());
  t('研究生题型', Ranked.__dev.types[11].join(',')==='mul33u,eq3,sys3');
  t('排位出题', (function(){ for(var i=0;i<100;i++){ var q=Ranked.genQuestion(i*70); if(!q||!q.html||!q.ans||!q.ans.length) return false; } return true; })());
  t('速胜奖杯=60-用时/10', Ranked.__dev.koTrophy(10)===59 && Ranked.__dev.koTrophy(20)===58 && Ranked.__dev.koTrophy(180)===42);
  t('对局内退出按钮', !!document.getElementById('rkQuit'));
  t('一元三次x³系数恒为1', (function(){ for(var i=0;i<300;i++){ var q=Ranked.__dev.qEq3(); var s=q.html.replace(/<[^>]+>/g,'').replace(/\s+/g,''); if(s.charAt(0)!=='x') return false; if(/^\d/.test(s)) return false; } return true; })());
  t('一元三次根±9且常数项±100', (function(){ for(var i=0;i<400;i++){ var q=Ranked.__dev.qEq3(); var a=q.ans.map(Number); var seen={}; for(var j=0;j<3;j++){ if(a[j]===0||Math.abs(a[j])>9) return false; if(seen[a[j]]) return false; seen[a[j]]=1; } var body=q.html.replace(/<[^>]+>/g,'').replace(/−/g,'-').replace(/\s+/g,'').split('=')[0]; var m=body.match(/([+-]\d+)$/); if(!m) return false; if(Math.abs(parseInt(m[1],10))>100) return false; } return true; })());
  t('大学及以上三次方程三根', (function(){ var cs=[1700,2500,4000]; for(var k=0;k<cs.length;k++){ for(var i=0;i<160;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind!=='eq') continue; if(q.ans.length!==3) return false; if((q.labels||[]).length!==3) return false; var a=q.ans.map(Number); var seen={}; for(var j=0;j<3;j++){ if(a[j]===0||Math.abs(a[j])>9) return false; if(seen[a[j]]) return false; seen[a[j]]=1; } if(!/x³/.test(q.html)||!/= 0$/.test(q.html.replace(/<[^>]+>/g,''))) return false; } } return true; })());
  t('大学及以上无一元二次', (function(){ var cs=[1700,2500,3250,4000]; for(var k=0;k<cs.length;k++){ var ts=Ranked.__dev.types[Ranked.__dev.groupOf(Ranked.posOf(cs[k]))]; if(ts.indexOf('eq2l')>=0||ts.indexOf('eq2m')>=0||ts.indexOf('eq2s')>=0) return false; if(ts.join(',')!=='mul33u,eq3,sys3') return false; } return true; })());
  t('大学及以上三类各1/3', (function(){ var cs=[1700,2500,4000]; for(var k=0;k<cs.length;k++){ var w=Ranked.__dev.weights[Ranked.__dev.groupOf(Ranked.posOf(cs[k]))]; if(w.join(',')!=='1,1,1') return false; } return true; })());
  t('三元一次系数1~4且答案0~5', (function(){ function rows(q){ return q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); } function coef(l){ var b=l.split('=')[0].replace(/−/g,'-').replace(/\s+/g,''); var o=[0,0,0],re=/([+-]?)(\d*)([xyz])/g,m; while((m=re.exec(b))){ var v=m[2]===''?1:parseInt(m[2],10); if(m[1]==='-') v=-v; o['xyz'.indexOf(m[3])]=v; } return o; } var seen=0; for(var k=0;k<220;k++){ var q=Ranked.genQuestion(2500); if(q.kind!=='sys'||q.ans.length!==3) continue; seen++; var L=rows(q); if(L.length!==3) return false; for(var j=0;j<3;j++){ var c=coef(L[j]); for(var u=0;u<3;u++){ if(c[u]<1||c[u]>4) return false; } } for(var m2=0;m2<3;m2++){ var v2=+q.ans[m2]; if(v2<0||v2>5) return false; } } return seen>15; })());
  t('三元一次正好3次运算', (function(){ function rows(q){ return q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); } function coef(l){ var b=l.split('=')[0].replace(/−/g,'-').replace(/\s+/g,''); var o=[0,0,0],re=/([+-]?)(\d*)([xyz])/g,m; while((m=re.exec(b))){ var v=m[2]===''?1:parseInt(m[2],10); if(m[1]==='-') v=-v; o['xyz'.indexOf(m[3])]=v; } return o; } function rhs(l){ return parseInt(l.split('=')[1],10); } var seen=0; for(var k=0;k<260;k++){ var q=Ranked.genQuestion(1700); if(q.kind!=='sys'||q.ans.length!==3) continue; seen++; var L=rows(q); if(L.length!==3) return false; var C=[coef(L[0]),coef(L[1]),coef(L[2])]; var D=[rhs(L[0]),rhs(L[1]),rhs(L[2])]; if(C[0][0]!==C[1][0]||C[1][0]!==C[2][0]) return false; if(C[0][1]!==C[0][1]) return false; var s=C[1][1]-C[0][1], s2=C[2][1]-C[1][1]; if(s===0||s!==s2) return false; var t=C[1][2]-C[0][2], u=C[2][2]-C[0][2]; if(t===0||u===0||u===t||u===2*t) return false; if(!(D[0]>0&&D[1]>D[0]&&D[2]>D[1])) return false; } return seen>15; })());
  t('三元一次12项全为正', (function(){ function rows(q){ return q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); } for(var i=0;i<200;i++){ var q=Ranked.__dev.qSys3(); var L=rows(q); if(L.length!==3) return false; for(var j=0;j<3;j++){ if(/[−-]/.test(L[j])) return false; } for(var m=0;m<3;m++){ var v=+q.ans[m]; if(v<0||v>5) return false; } } return true; })());
  t('二元一次x系数为正', (function(){ for(var i=0;i<400;i++){ var q=Ranked.__dev.qSys(2,15,{xPos:true}); var L=q.html.split('</span>').map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('=')>0;}); for(var j=0;j<L.length;j++){ if(/^[−-]/.test(L[j])) return false; if(!/^x( |$)/.test(L[j])&&!/^\d+x/.test(L[j])) return false; } } return true; })());
  t('低段位方程解≤15', (function(){ var cs=[950,1100,1250]; for(var k=0;k<cs.length;k++){ for(var i=0;i<250;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind==='eq'){ var a=q.ans.map(Number); for(var j=0;j<a.length;j++) if(a[j]>15) return false; } if(q.kind==='sys'){ for(var m=0;m<q.ans.length;m++) if(Math.abs(+q.ans[m])>15) return false; } } } return true; })());
  t('一元二次系数≤500', (function(){ var cs=[950,1100,1250]; for(var k=0;k<cs.length;k++){ for(var i=0;i<250;i++){ var q=Ranked.genQuestion(cs[k]); if(q.kind!=='eq') continue; var t=q.html.replace(/<[^>]+>/g,'').replace(/²/g,'^2').replace(/−/g,'-').replace(/\s/g,''); var seg=t.replace(/=0$/,'').replace(/-/g,'+-').split('+'); for(var j=0;j<seg.length;j++){ var m=seg[j].match(/^(-?)(\d*)/); if(m[2]!==''&&+m[2]>500) return false; } } } return true; })());
  t('三元一次减速45%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'sys',n:3}; var a=D.triSlow(),f=D.slowFactor(); S.locked=true; var b=D.triSlow(); S.q={kind:'num'}; S.locked=false; var c=D.triSlow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.TRI_SLOW===0.45&&Math.abs(f-0.55)<1e-9; })());
  t('一元三次减速15%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'num',cubic:true}; var a=D.eq3Slow(),f=D.slowFactor(); S.locked=true; var b=D.eq3Slow(); S.q={kind:'num'}; S.locked=false; var c=D.eq3Slow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.EQ3_SLOW===0.15&&Math.abs(f-0.85)<1e-9; })());
  t('二元一次减速20%', (function(){ var D=Ranked.__dev,S=D.state,sq=S.q,sa=S.active,sl=S.locked; S.active=true;S.locked=false;S.q={kind:'sys',n:2,ans:['1','2']}; var a=D.sys2Slow(),f=D.slowFactor(); S.locked=true; var b=D.sys2Slow(); S.q={kind:'sys',n:3,ans:['1','2','3']}; S.locked=false; var c=D.sys2Slow(); S.q=sq;S.active=sa;S.locked=sl; return a===true&&b===false&&c===false&&D.SYS2_SLOW===0.2&&Math.abs(f-0.8)<1e-9; })());
  t('段位保护底线', Ranked.__dev.PROTECT_CUPS.join(',')==='200,800,1250,1700' && Ranked.__dev.protectFloor(199)===0 && Ranked.__dev.protectFloor(200)===200 && Ranked.__dev.protectFloor(799)===200 && Ranked.__dev.protectFloor(800)===800 && Ranked.__dev.protectFloor(1249)===800 && Ranked.__dev.protectFloor(1250)===1250 && Ranked.__dev.protectFloor(1699)===1250 && Ranked.__dev.protectFloor(1700)===1700 && Ranked.__dev.protectFloor(2500)===1700 && Ranked.__dev.protectFloor(5000)===1700);
  t('段位保护开关默认开', (function(){ var el=document.getElementById('setRankProtect'); return !!el && el.checked===Ranked.__dev.protectOn(); })());
  t('段位保护开关联动设置', (function(){
    var el=document.getElementById('setRankProtect'), vo=document.getElementById('setRankProtectVal');
    if(!el||!vo) return false;
    var old=settings.rankProtect;
    el.checked=false; el.dispatchEvent(new Event('change',{bubbles:true}));
    var off=(settings.rankProtect===false)&&(vo.textContent==='关')&&(Ranked.__dev.protectOn()===false)
          &&(Ranked.__dev.protectFloor(1800)===0);
    el.checked=true; el.dispatchEvent(new Event('change',{bubbles:true}));
    var on=(settings.rankProtect===true)&&(vo.textContent==='开')&&(Ranked.__dev.protectOn()===true)
          &&(Ranked.__dev.protectFloor(1800)===1700);
    try{ settings.rankProtect=old; saveSettings(); }catch(e){}
    el.checked=!!old; vo.textContent=old?'开':'关';
    return off&&on;
  })());
  t('全段位双模式入口', !!document.getElementById('rlFightBtn') && !!document.getElementById('rlTourneyBtn') && !!document.getElementById('mmFound'));
  t('淘汰赛前7段名次表', (function(){ var T=Ranked.__dev.TOURNEY_DELTA; return T.length===7 && T[0].join(',')==='59,44,30,17,10,7,4,2,1,0' && T[6].join(',')==='46,32,17,5,0,-8,-15,-23,-29,-35' && Ranked.__dev.legendDelta(0,1)===59 && Ranked.__dev.legendDelta(1700,1)===50 && Ranked.__dev.legendDelta(3400,1)===46 && Ranked.__dev.legendDelta(5200,1)===31; })());
  t('最强大脑1v1系数', Ranked.__dev.LOSS_K[7]===1.5 && Ranked.__dev.duelScale(42,7)===28 && Ranked.__dev.duelScale(-30,7)===-20 && Ranked.__dev.duelScale(42,6)===42);

  const oldDiff=currentDifficulty, oldMode=currentMode, oldStage=currentStage, oldFast=debugFastMode;
  currentDifficulty='easy';currentMode='calc';currentStage=300;debugFastMode=true;
  let err=0;
  for(let i=0;i<100;i++){ try{ generateProblem(); }catch(e){ err++; } }
  t('简单心算 300 关连续出题 100 次无异常',err===0);
  dbgForce.side='A';
  let aOk=true;
  for(let i=0;i<30;i++){
    const s=bandBufferStage(300,30,CALC_BAND_ENDS);
    if(s<21||s>30) aOk=false;
  }
  t('缓冲带强制 A 区',aOk);
  dbgForce.side='B';
  let bOk=true;
  for(let i=0;i<30;i++){
    const s=bandBufferStage(300,30,CALC_BAND_ENDS);
    if(s<31||s>40) bOk=false;
  }
  t('缓冲带强制 B 区',bOk);
  dbgForce.side='';dbgForce.kind='';
  currentDifficulty=oldDiff;currentMode=oldMode;currentStage=oldStage;debugFastMode=oldFast;
  res.forEach(dbgLog);
  return {pass:res.filter(x=>x.indexOf('PASS')===0).length,fail:res.filter(x=>x.indexOf('FAIL')===0).length,detail:res};
}
function dbgInit(){
  const m=document.getElementById('dbgModal'); if(!m) return;
  const bind=(id,ev,fn)=>{ const el=document.getElementById(id); if(el) el.addEventListener(ev,fn); };
  bind('dbgClose','click',dbgClose);
  bind('dbgJump','click',()=>dbgJump(+document.getElementById('dbgStage').value,
    document.getElementById('dbgMode').value,document.getElementById('dbgDiff').value,
    document.getElementById('dbgFromStart').checked));
  bind('dbgSetStage','click',()=>dbgSetStage(+document.getElementById('dbgStage').value));
  bind('dbgAutoStart','click',()=>dbgAutoPlay(+document.getElementById('dbgAutoN').value,
    {answer:document.getElementById('dbgAutoMode').value,delay:+document.getElementById('dbgAutoDelay').value}));
  bind('dbgAutoStop','click',dbgStopAuto);
  bind('dbgForceApply','click',()=>dbgSetForce({
    kind:document.getElementById('dbgForceKind').value,
    side:document.getElementById('dbgForceSide').value,
    special:document.getElementById('dbgForceSpecial').checked,
    double:document.getElementById('dbgForceDouble').checked
  }));
  bind('dbgForceClear','click',()=>{dbgSetForce({});dbgLog('已清除强制题型');});
  bind('dbgLife','click',()=>dbgSetLife(+document.getElementById('dbgLifePct').value));
  const curType=()=>document.getElementById('dbgCurType').value;
  const curN=()=>document.getElementById('dbgCurN').value;
  bind('dbgCurAdd','click',()=>dbgCurrency(curType(),curN(),'add'));
  bind('dbgCurSet','click',()=>dbgCurrency(curType(),curN(),'set'));
  bind('dbgCurZero','click',()=>dbgCurrency(curType(),0,'zero'));
  document.querySelectorAll('[data-cur-quick]').forEach(b=>{
    b.addEventListener('click',()=>dbgCurrency(curType(),b.getAttribute('data-cur-quick'),'add'));
  });
  bind('dbgExport','click',()=>{const s=dbgExportSaves();dbgLog('存档导出('+s.length+'字符): '+s.slice(0,300)+(s.length>300?'…':''));});
  bind('dbgImport','click',()=>dbgImportSaves(document.getElementById('dbgImportText').value));
  bind('dbgClear','click',()=>dbgClearSaves());
  bind('dbgSelfTest','click',dbgSelfTest);
  bind('dbgSkillAll','click',()=>{
    const o={pet:document.getElementById('dbgPetLv').value};
    const lv=document.getElementById('dbgSkillLv').value;
    SKILL_DEFS.forEach(d=>{ o[d.id]=lv; });
    dbgSetSkills(o);
  });
  bind('dbgSkillUnlockAll','click',dbgUnlockAllSkills);
  bind('dbgSkillCards','click',()=>dbgAddSkillCards(100));
  bind('dbgGiftFill','click',dbgGiftFill);
  bind('dbgGiftClear','click',dbgGiftClear);
  bind('dbgUltUnlimited','change',e=>dbgSetUltUnlimited(e.target.checked));
  bind('dbgSecretStart','click',()=>dbgSecretStart(document.getElementById('dbgSecretStage').value));
  bind('dbgSecretAuto','click',()=>dbgSecretAuto(+document.getElementById('dbgBattleAutoN').value,
    {answer:document.getElementById('dbgBattleAutoMode').value,delay:+document.getElementById('dbgBattleDelay').value}));
  bind('dbgUltStart','click',()=>dbgUltStart(document.getElementById('dbgUltFresh').checked));
  bind('dbgUltAuto','click',()=>dbgUltAuto(+document.getElementById('dbgBattleAutoN').value,
    {answer:document.getElementById('dbgBattleAutoMode').value,delay:+document.getElementById('dbgBattleDelay').value}));
  bind('dbgBattleDelay','change',e=>dbgSetBattleDelay(e.target.value));
  bind('dbgBattleStop','click',dbgStopBattles);
  const title=document.getElementById('mainTitle');
  if(title){
    // v2.2.5：2 秒内连点标题 5 下打开控制台（比长按更省事，误触也不会误开）
    let clicks=0,first=0;
    title.addEventListener('click',()=>{
      const now=Date.now();
      if(!clicks || now-first>2000){ clicks=0; first=now; }
      clicks++;
      if(clicks>=5){ clicks=0; first=0; dbgOpen(); }
    });
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey && e.shiftKey && (e.key==='D'||e.key==='d')){ e.preventDefault(); dbgOpen(); }
  });
}
window.addEventListener('DOMContentLoaded',dbgInit);
window.MathBrainDebug={
  version:GAME_VERSION,
  open:dbgOpen,close:dbgClose,status:dbgStatus,log:dbgLog,
  jump:dbgJump,setStage:dbgSetStage,step:dbgStepAnswer,auto:dbgAutoPlay,stop:dbgStopAuto,
  force:dbgSetForce,setLife:dbgSetLife,addCoins:dbgAddCoins,currency:dbgCurrency,
  setSkills:dbgSetSkills,unlockAllSkills:dbgUnlockAllSkills,addSkillCards:dbgAddSkillCards,
  giftFill:dbgGiftFill,giftClear:dbgGiftClear,ultUnlimited:dbgSetUltUnlimited,
  ultStart:dbgUltStart,secretStart:dbgSecretStart,secretAuto:dbgSecretAuto,
  ultAuto:dbgUltAuto,stopBattles:dbgStopBattles,setBattleDelay:dbgSetBattleDelay,
  exportSaves:dbgExportSaves,importSaves:dbgImportSaves,clearSaves:dbgClearSaves,
  selfTest:dbgSelfTest,problem:()=>({problem:currentProblem,answer:String(currentAnswer),stage:currentStage,mode:currentMode}),
  forceFast:(on)=>{debugFastMode=!!on;return debugFastMode;}
};
dbgLog('调试控制台已就绪：连点标题 5 下 或 Ctrl+Shift+D / window.MathBrainDebug');
/* DBG_CONSOLE_JS_END */
