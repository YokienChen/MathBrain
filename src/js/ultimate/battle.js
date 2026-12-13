/* ---------- 状态与出题 ---------- */
let ultState=null, ultTick=null;
function ultNewProblem(k){
  let op='+',a,b,ans;
  let type='add';
  if(k<=100) type='add';
  else if(k<=149) type=(Math.random()*100<ultAddSubProb(k))?'add':'mul';
  else type='mul';
  if(type==='add'){
    const L=ultAddLimit(k), lo=Math.max(1,Math.floor(L*0.3));
    const big=getRandomInt(Math.min(lo,Math.floor(L)),Math.max(lo,Math.floor(L)));
    const small=getRandomInt(lo,big);
    op=Math.random()<0.5?'+':'−';
    if(op==='+'){ a=big;b=small;ans=big+small; }
    else{ a=big;b=small;ans=big-small; }         // big>=small 保证非负
  }else{
    const cap=Math.max(2,Math.floor(ultFactorCap(k)));
    const lo=Math.max(1,Math.floor(cap*0.3));
    a=getRandomInt(lo,cap); b=getRandomInt(lo,cap);
    op='×'; ans=a*b;
  }
  const special=ultIsSpecial(k);
  let hideIdx=-1,hidePos=0;
  if(special){
    // v1.1.1：与秘境一致，🔥 只波及一位数字。优先选位数≥2 的操作数
    const sa=String(a).length, sb=String(b).length;
    hideIdx=(sa>=2&&sb>=2)?(Math.random()<0.5?0:1):(sa>=2?0:1);
    const len=String(hideIdx===0?a:b).length;
    hidePos=len>1?getRandomInt(0,len-1):0;
  }
  return {a:a,b:b,op:op,ans:ans,special:special,hideIdx:hideIdx,hidePos:hidePos,revealed:false,qStart:Date.now()};
}
/* v2.5.0：终极挑战不连续出同一道题 */
function ultQuestionKey(q){ return q?(q.a+'|'+q.op+'|'+q.b):''; }
function ultNewProblemDedup(stage){
  let q=ultNewProblem(stage), prev=ultQuestionKey(ultState&&ultState.q);
  for(let i=0;i<24 && ultQuestionKey(q)===prev;i++) q=ultNewProblem(stage);
  return q;
}
// v1.1.1：数字位替换（pos=0 个位），用字符串操作避免大数精度问题
function ultDigitAt(n,pos){
  const s=String(n),p=s.length-1-pos;
  return (p>=0&&p<s.length)?Number(s[p]):0;
}
function ultFireNumber(n,pos){
  const s=String(n),p=s.length-1-pos;
  return (p<0||p>=s.length)?s:s.slice(0,p)+'🔥'+s.slice(p+1);
}
function ultFireHTML(n,pos){
  return ultFireNumber(n,pos).replace(/🔥/g,'<span class="fire">🔥</span>');
}
function ultProblemHTML(q){
  const whole=q.wholeHide;   // v1.1.0 旧存档：整个操作数被遮，保持原样
  const a=(q.special&&!q.revealed&&q.hideIdx===0)?(whole?'<span class="fire">🔥</span>':ultFireHTML(q.a,q.hidePos)):String(q.a);
  const b=(q.special&&!q.revealed&&q.hideIdx===1)?(whole?'<span class="fire">🔥</span>':ultFireHTML(q.b,q.hidePos)):String(q.b);
  return a+' '+q.op+' '+b;
}
function ultInputStr(q){ return q.special?String(ultDigitAt(q.hideIdx===0?q.a:q.b,q.hidePos)):''; }

/* ---------- 启动 / 恢复 ---------- */
function ultStart(resume){
  const meta=ultLoad();
  const saved=(resume&&meta.save)?meta.save:null;
  // v1.2.0：每天1次机会（凌晨3点刷新）；续玩同一局不占新机会
  if(!saved){
    if(!ultCanPlay()){ ultToast('今日挑战机会已用完，'+ultNextResetText()); return; }
    meta.lastPlayDay=ultDayKey();
    ultSave(meta);
  }
  // v3.0.0：技能在开局时锁定（可同时多个，赛季已废除）
  const act=activeSkillIds('ult');
  const sklv={};
  act.forEach(id=>{ sklv[id]=skLv(id); });
  const maxLife=ULT_MAX_LIFE*(act.indexOf('spring')>=0?(1+springHpPct(sklv.spring)/100):1);
  ultState={
    stage:saved?saved.stage:1,
    hp:saved?saved.hp:maxLife,
    ice:saved?saved.ice:0,
    blue:saved?saved.blue:0,
    act:saved&&Array.isArray(saved.act)?saved.act:act,
    sklv:saved&&saved.sklv?saved.sklv:sklv,
    cloneUsed:saved?!!saved.cloneUsed:false,
    cloneAlive:saved?!!saved.cloneAlive:false,
    cloneLeft:saved?(Number(saved.cloneLeft)||0):0,
    heroDead:saved?!!saved.heroDead:false,
    maxLife:saved?(saved.maxLife||maxLife):maxLife,
    iceUsed:saved?(saved.iceUsed||0):0,
    yellow:saved?(saved.yellow||0):0,
    yellowCharges:saved?(saved.yellowCharges||0):0,
    lockedQuestion:saved?!!saved.lockedQuestion:false,
    input:'', active:true, locked:false,
    saveArmed:false, pauseArmed:false, paused:false
  };
  stopAllScreens();
  ultScreen.style.display='flex';
  // v1.1.3 修复题目空白：两段式保存退出/暂停会隐藏题目与控件，恢复时必须复位
  ultProblemEl.style.visibility='';
  if(ultKeyboard) ultKeyboard.style.display='';
  if(ultIceBtn) ultIceBtn.style.display='';
  if(ultSaveBtn) ultSaveBtn.style.display='none';   // v2.5.0：保存退出并入 ⏸️
  if(ultPauseBtn) ultPauseBtn.style.display='';
  if(ultYellowBtn) ultYellowBtn.style.display=ultHas(ultState,'autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=ultHas(ultState,'autumn')?'flex':'none';
  if(ultCloneBtn) ultCloneBtn.style.display=ultHas(ultState,'clone')?'':'none';
  if(ultWinterFlash) ultWinterFlash.classList.remove('flash');
  if(ultPausePanel) ultPausePanel.style.display='none';
  const coinBadge=document.querySelector('.coin-badge'); if(coinBadge) coinBadge.style.display='none';
  ultInitKeyboard();
  if(saved&&saved.q){
    ultState.q=saved.q; ultState.q.qStart=Date.now();
    if(ultState.q.special&&ultState.q.hidePos===undefined){ ultState.q.wholeHide=true; ultState.q.hidePos=0; }
  }else{
    ultState.q=ultNewProblemDedup(ultState.stage);
  }
  ultWriteSave(ultState,'active');   // v1.1.5：进入战斗即为进行中，续玩后再次杀后台同样按弃权处理
  ultRender();
  if(ultTick) clearInterval(ultTick);
  ultTick=setInterval(ultUltTick,100);
  AudioSys.music('ult');                          // v2.5.0：终极挑战背景音乐
  startTime=Date.now();
}
function stopAllScreens(){
  startScreen.style.display='none';
  gameScreen.style.display='none';
  resultScreen.style.display='none';
  sec.select.style.display='none';sec.battle.style.display='none';sec.result.style.display='none';
  const petEl=document.getElementById('petScreen'); if(petEl) petEl.style.display='none';
  const rankEl=document.getElementById('rankScreen'); if(rankEl) rankEl.style.display='none';
  ultScreen.style.display='none';
  const ur=document.getElementById('ultResultScreen'); if(ur) ur.style.display='none';
}
function ultInitKeyboard(){
  ultKeyboard.innerHTML='';
  ['1','2','3','4','5','6','7','8','9','删除','0','提交'].forEach(t=>{
    const b=document.createElement('button');
    b.className='key '+(t==='删除'?'key-del':(t==='提交'?'key-submit':''));
    b.textContent=t;
    b.addEventListener('click',()=>ultKey(t));
    ultKeyboard.appendChild(b);
  });
}
function ultKey(t){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  // v1.1.4：提交键不受 hint 清除影响；hint 提示仅在实际输入数字/删除时清除
  if(t==='提交'){ ultSubmit(); return; }
  if(ultInputEl.classList.contains('hint')){ ultInputEl.classList.remove('hint'); s.input=''; }
  if(t==='删除') s.input=s.input.slice(0,-1);
  else s.input+=t;
  ultRender();
}
function ultUseIce(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  if(!s.q.special||s.q.revealed||s.ice<=0) return;
  s.ice--; s.q.revealed=true;
  if(ultHas(s,'winter')){
    s.iceUsed++;
    if(ultWinterFlash){ ultWinterFlash.classList.remove('flash'); void ultWinterFlash.offsetWidth; ultWinterFlash.classList.add('flash'); }
  }
  ultRender();
}
function ultUseYellow(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  if(!ultHas(s,'autumn')||s.yellowCharges<=0) return;
  s.yellowCharges--;
  s.lockedQuestion=true;
  ultToast('🟨 黄牌警告：本题锁血，可无限试错！');
  ultRender();
}
function ultUltTick(){
  const s=ultState;
  if(!s||!s.active||s.paused) return;
  // 克隆体只有寿命：每 0.1 秒扣一次；本体倒下后靠它继续撑
  if(s.cloneAlive){
    s.cloneLeft=Math.max(0,s.cloneLeft-0.1);
    if(s.cloneLeft<=0){ s.cloneAlive=false; if(s.heroDead){ ultFinish(); return; } }
  }
  const dps=s.heroDead?0:ultCurrentDps(s);
  s.hp=Math.max(0,s.hp-dps*0.1*(typeof Guard!=='undefined'?Guard.splitMult():1));
  if(s.hp<=0){
    if(s.cloneAlive&&!s.heroDead){ s.heroDead=true; s.hp=0; ultToast('💀 本体倒下，克隆体还在战斗！'); }
    else { ultFinish(); return; }
  }
  // 血量掉到 30% 以下还没手动用，就自动召唤
  if(ultHas(s,'clone')&&!s.cloneUsed&&!s.heroDead&&s.hp>0&&s.hp<=s.maxLife*0.003) ultUseClone(true);
  ultRender();
}
function ultUseClone(auto){
  const s=ultState;
  if(!s||!s.active||s.paused||s.heroDead) return;
  if(!ultHas(s,'clone')||s.cloneUsed||s.cloneAlive) return;
  s.cloneUsed=true; s.cloneAlive=true; s.cloneLeft=cloneDur(ultLv(s,'clone'));
  try{ AudioSys.sfx('star'); }catch(e){}
  if(!auto) ultToast('🪞 克隆体登场，存活 '+fmtClock(s.cloneLeft));
  ultRender();
}
/* v2.5.0：终极挑战每过 10 关，螃蟹说一句不服气的话（无攻击性敏感词） */
const ULT_CRAB_LINES=[
  '哼，刚才那题算你走运！',
  '可恶，居然还能答对？',
  '别得意，我可是巨型螃蟹！',
  '无能狂怒……才、才没有！',
  '我、我只是让着你而已！',
  '好胜心满满的你，真讨厌！',
  '再来十关，我一定会赢！',
  '气到冒烟，怎么又答对了！'
];
let ultCrabTalkTimer=null;
function ultCrabTalk(){
  const b=document.getElementById('crabBubble'); if(!b) return;
  const n=(ultState&&ultState.stage)||1;
  const idx=Math.max(0,Math.floor(n/10)-1)%ULT_CRAB_LINES.length;
  b.textContent=ULT_CRAB_LINES[idx];
  b.classList.add('show');
  AudioSys.voice('crab');
  clearTimeout(ultCrabTalkTimer);
  ultCrabTalkTimer=setTimeout(()=>b.classList.remove('show'),2600);
}
function ultSubmit(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused||!s.input) return;
  let u; try{ u=BigInt(s.input); }catch(e){ return; }
  s.locked=true;
  countQuestion();
  const q=s.q;
  if(u===BigInt(q.ans)){
    const t=(Date.now()-q.qStart)/1000;
    // v1.1.3：前70关不累积蓝条（直面火焰），第71关起才积累
    if(s.stage>=ULT_BLUE_UNLOCK){
      const baseGain=ultBlueGain(t);
      const blueBoost=(ultHas(s,'winter')?1+winterBlueRate(ultLv(s,'winter'))/100:1)*ultCloneBoost(s);
      s.blue+=baseGain*blueBoost;
      while(s.blue>=100){ s.blue-=100; s.ice++; }
      // v2.0.0 黄牌警告：积累速度为蓝条的指定百分比，蓄满得1次锁血机会
      if(ultHas(s,'autumn')){
        s.yellow+=baseGain*autumnRate(ultLv(s,'autumn'))/100*ultCloneBoost(s);
        while(s.yellow>=100){ s.yellow-=100; s.yellowCharges++; }
      }
    }
    s.lockedQuestion=false;
    s.stage++;
    V430.ultMilestone(s.stage);
    // v2.5.0：答对扔炸弹 + 音效；每过 10 关螃蟹不服气地喊话
    secretThrow('ultHeroFighter','ultCrabFighter','💣',null,'#ffd54f');
    AudioSys.sfx('bomb');
    if(s.stage%10===0) ultCrabTalk();
    // 两段式：在切下一题的瞬间，题目先隐藏，再执行保存退出或暂停（不提前透题）
    if(s.saveArmed || s.pauseArmed){
      const goSave=s.saveArmed;
      s.q=ultNewProblemDedup(s.stage);
      s.input=''; s.locked=false;
      ultWriteSave(s);                       // v1.1.2 自动存档
      ultProblemEl.style.visibility='hidden';
      if(goSave){ ultSaveAndExit(); }
      else{ ultApplyPause(); }
      return;
    }
    s.q=ultNewProblemDedup(s.stage);
    s.input='';
    s.locked=false;
    ultWriteSave(s);                         // v1.1.2 每答对一题自动存档，杀后台也能续
    ultRender();
  }else{
    // v2.5.0：答错挨飞刀 + 音效
    secretThrow('ultCrabFighter','ultHeroFighter','🔪',null,'#ff6b6b');
    AudioSys.sfx('knife');
    // v2.0.0 黄牌锁血：本题内螃蟹不造成任何伤害（含答错扣血）
    if(!s.lockedQuestion&&!s.heroDead){
      s.hp=Math.max(0,s.hp-25);
      if(s.hp<=0&&!s.cloneAlive){ ultFinish(); return; }
      if(s.hp<=0){ s.heroDead=true; ultToast('💀 本体倒下，克隆体还在战斗！'); }
    }
    ultWriteSave(s);                         // v1.1.2 扣血后同步存档
    // 🔥 未被冰熄灭时答错：提示上一个答案比正确答案大/小（仅本次，2秒）
    if(q.special&&!q.revealed){
      const hint=u>BigInt(q.ans)?'上一个答案比正确答案大了':'上一个答案比正确答案小了';
      ultInputEl.textContent=hint;
      ultInputEl.classList.add('hint');
      // v1.1.4：2秒后清除提示时，必须确认仍是同一道题，否则会覆盖新题的输入显示
      setTimeout(()=>{
        if(ultState===s&&s.q===q&&ultInputEl.classList.contains('hint')){
          ultInputEl.classList.remove('hint'); ultInputEl.textContent=s.input||' ';
        }
      },2000);
    }
    s.input='';
    s.locked=false;
    ultRender();
  }
}
function ultRender(){
  const s=ultState; if(!s) return;
  ultStageEl.textContent=s.stage;
  const pct=s.hp/ultMaxLife(s)*100;
  ultHpFill.style.width=pct+'%';
  ultHpPct.textContent=pct.toFixed(1)+'%';           // 终极挑战红条精确 0.1%
  // v1.1.3：前70关蓝条白字提示解锁条件，第71关起显示百分比
  if(s.stage<ULT_BLUE_UNLOCK){
    ultBlueFill.style.width='0%';
    ultBluePct.textContent='🔒';
  }else{
    ultBlueFill.style.width=Math.min(100,s.blue)+'%';
    ultBluePct.textContent=Math.round(s.blue)+'%';      // 蓝条精确 1%
  }
  const bonus=ultEffectiveBonus(s);
  ultBonusEl.textContent='敌方加成：🔪'+(bonus>=0?'+':'')+bonus.toFixed(1)+'%';
  if(ultAllyBonus){
    ultAllyBonus.style.display=ultHas(s,'spring')?'':'none';
    if(ultHas(s,'spring')) ultAllyBonus.textContent='我方加成：+'+springHpPct(ultLv(s,'spring')).toFixed(1)+'%';
  }
  if(ultCatReduction){
    ultCatReduction.style.display=ultHas(s,'summer')?'':'none';
    if(ultHas(s,'summer')) ultCatReduction.textContent='🐈 减免：-'+summerReduce(ultLv(s,'summer')).toFixed(2)+'/秒';
  }
  if(ultYellowWrap){
    ultYellowWrap.style.display=ultHas(s,'autumn')?'flex':'none';
    if(ultHas(s,'autumn')){
      if(s.stage<ULT_BLUE_UNLOCK){ ultYellowFill.style.width='0%'; ultYellowPct.textContent='🔒'; }
      else{ ultYellowFill.style.width=Math.min(100,s.yellow)+'%'; ultYellowPct.textContent=Math.round(s.yellow)+'%'; }
    }
  }
  ultIceCount.textContent=s.ice;
  if(ultIceBtn) ultIceBtn.disabled=!(s.q&&s.q.special&&!s.q.revealed&&s.ice>0);
  if(ultYellowCount) ultYellowCount.textContent=s.yellowCharges;
  if(ultYellowBtn) ultYellowBtn.disabled=!(ultHas(s,'autumn')&&s.yellowCharges>0);
  if(ultCloneBtn){
    ultCloneBtn.style.display=ultHas(s,'clone')?'':'none';
    ultCloneBtn.disabled=!(ultHas(s,'clone')&&!s.cloneUsed&&!s.heroDead);
    if(ultCloneCount) ultCloneCount.textContent=(s.cloneUsed&&!s.cloneAlive)?'✓':(s.cloneAlive?Math.ceil(s.cloneLeft)+'s':'1');
  }
  if(ultCloneFighter){
    const show=!!(s.cloneAlive||(s.cloneUsed&&!s.heroDead&&s.cloneLeft>0));
    ultCloneFighter.style.display=show?'flex':'none';
    if(show&&ultCloneTimer) ultCloneTimer.textContent=fmtClock(s.cloneLeft);
    if(show) layoutClone();
    ultCloneFighter.classList.toggle('gone',!s.cloneAlive);
  }
  if(!ultInputEl.classList.contains('hint')) ultInputEl.textContent=s.input||' ';
  ultProblemEl.innerHTML=ultProblemHTML(s.q);
  fitProblemLine(ultProblemEl,10);             // v2.1.0：终极挑战算式同样强制单行
}
