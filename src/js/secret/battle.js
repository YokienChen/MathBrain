/* ================= 秘境挑战 · 战斗系统 ================= */
const SECRET_SAVE_KEY='mathbrain_secret_v1';
const SECRET_INIT_LEVEL=35;   // v4.5.0：新用户只显示1-35关（钥匙线从40提前到35），通关最后一关解锁下一关，无上限
const sec={
  select:document.getElementById('secretSelectScreen'),
  battle:document.getElementById('secretBattleScreen'),
  result:document.getElementById('secretResultScreen'),
  grid:document.getElementById('secretGrid'),
  levelTitle:document.getElementById('secretLevelTitle'),
  score:document.getElementById('secretScore'),
  problem:document.getElementById('secretProblem'),
  hints:document.getElementById('secretHints'),
  input:document.getElementById('secretInputDisplay'),
  bonus:document.getElementById('secretBonus'),
  allyBonus:document.getElementById('secretAllyBonus'),
  catBonus:document.getElementById('secretCatBonus'),
  passive:document.getElementById('secretPassive'),
  heroFill:document.getElementById('heroHpFill'),
  heroText:document.getElementById('heroHpText'),
  monFill:document.getElementById('monsterHpFill'),
  monText:document.getElementById('monsterHpText'),
  hero:document.getElementById('heroFighter'),
  monster:document.getElementById('monsterFighter'),
  keyboard:document.getElementById('secretKeyboard'),
  pauseBtn:document.getElementById('secretPauseBtn'),
  pausePanel:document.getElementById('secretPausePanel'),
  rTitle:document.getElementById('secretResultTitle'),
  rLevel:document.getElementById('secretResultLevel'),
  rStars:document.getElementById('secretResultStars'),
  rStats:document.getElementById('secretResultStats'),
  rLines:document.getElementById('secretResultLines')
};
let secretState=null,secretTick=null;

function loadSecretSaves(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(SECRET_SAVE_KEY);
    if(!raw) raw=localStorage.getItem(SECRET_SAVE_KEY);
    const o=raw?JSON.parse(raw):null;
    return (o&&typeof o==='object'&&!Array.isArray(o))?o:{};
  }catch(e){return {};}
}
function saveSecretSaves(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(SECRET_SAVE_KEY,s); }catch(e){}
  try{ localStorage.setItem(SECRET_SAVE_KEY,s); }catch(e){}
}
function secretStarHTML(n){
  let s='';
  for(let i=0;i<3;i++) s+='<span class="'+(i<n?'on':'')+'">★</span>';
  return s;
}
function secretStarsFor(v,lines){
  if(v>=lines.maxScore) return 3;
  if(v>=lines.twoScore) return 2;
  if(v>=lines.minScore) return 1;
  return 0;
}
function secretMaxVisible(){
  // v1.2.0：显示到第 max(40, 已通关最高关+1) 关，无上限；可由40直接往上打
  const saves=loadSecretSaves();
  let max=SECRET_INIT_LEVEL;
  for(const key in saves){
    const rec=saves[key], k=Number(key);
    if(Number.isInteger(k)&&rec&&rec.stars>0&&k+1>max) max=k+1;
  }
  return max;
}
function renderSecretGrid(){
  const saves=loadSecretSaves();
  const maxVisible=secretMaxVisible();
  let html='';
  for(let k=1;k<=maxVisible;k++){
    const rec=saves[k]||{best:0,stars:0};
    html+='<div class="secret-cell '+(rec.stars>0?'cleared':'')+'" data-k="'+k+'">'+
      '<div class="lv">第'+k+'关</div><div class="st">'+secretStarHTML(rec.stars)+'</div>'+
      '<div class="bs">'+(rec.best>0?(Math.round(rec.best)+'分'):'未挑战')+'</div></div>';
  }
  sec.grid.innerHTML=html;
  sec.grid.querySelectorAll('.secret-cell').forEach(el=>{
    el.addEventListener('click',()=>secretStartLevel(Number(el.dataset.k)));
  });
}
function secretShow(which){
  if(which!=='battle') AudioSys.music('');        // v2.5.0：离开战斗停止背景音乐
  startScreen.style.display='none';gameScreen.style.display='none';resultScreen.style.display='none';
  sec.select.style.display='none';sec.battle.style.display='none';sec.result.style.display='none';
  // v8.2：秘境战斗过程中不显示持有的货币（金币/钥匙），其余页面正常显示
  const coinBadge=document.querySelector('.coin-badge');
  if(coinBadge) coinBadge.style.display=(which==='battle')?'none':'flex';
  const petEl=document.getElementById('petScreen'); if(petEl) petEl.style.display='none';
  const rankEl=document.getElementById('rankScreen'); if(rankEl) rankEl.style.display='none';
  if(which==='menu'){ startScreen.style.display='flex'; renderCoins(); }
  else if(which==='select'){ sec.select.style.display='flex'; renderSecretGrid(); }
  else if(which==='battle') sec.battle.style.display='flex';
  else if(which==='result') sec.result.style.display='flex';
  else if(which==='pet'){ petEl.style.display='flex'; renderPet(); renderCoins(); }
  else if(which==='rank'){ rankEl.style.display='flex'; renderRank(); renderCoins(); }
}
function secretInitKeyboard(){
  sec.keyboard.innerHTML='';
  ['1','2','3','4','5','6','7','8','9','删除','0','提交'].forEach(t=>{
    const b=document.createElement('button');
    b.className='key '+(t==='删除'?'key-del':(t==='提交'?'key-submit':''));
    b.textContent=t;
    b.addEventListener('click',()=>secretKey(t));
    sec.keyboard.appendChild(b);
  });
}
function secretKey(t){
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不接受输入
  if(t==='删除') s.input=s.input.slice(0,-1);
  else if(t==='提交'){ secretSubmit(); return; }
  else s.input+=t;
  sec.input.textContent=s.input||' ';
}
function secretStartLevel(k){
  const lines=secretStarLines(k);
  // v1.2.0：本局开始时锁定宠物等级与技能状态（心情已删除）
  const v7=loadV7();
  const lv=v7.petLevel;
  const reduction=moodBurnReduction(lv);
  // v3.0.0：技能改为永久技能，按「生效中」快照本局；猫咪减伤被动始终保留且不占槽
  const act=activeSkillIds('secret'), sklv={};
  act.forEach(id=>{ sklv[id]=skLv(id); });
  const maxHP=Math.round(1000*(act.indexOf('spring')>=0?(1+springHpPct(sklv.spring)/100):1));
  secretState={
    level:k,active:true,locked:false,input:'',idx:0,paused:false,pauseArmed:false, // v2.2.7 暂停支持
    playerHP:maxHP,maxHP:maxHP,enemyHP:lines.enemyHP,enemyMax:lines.enemyHP,
    score:0,correct:0,wrong:0,qStart:0,q:null,
    noSpecial:{v:0},lines:lines,startedAt:Date.now(),
    levelSnapshot:lv,burnReduction:reduction,
    act:act,sklv:sklv,clusterStacks:[],   // 集束炸弹的弹片层数
    steadfastReady:act.indexOf('steadfast')>=0,
    shieldReady:act.indexOf('shield')>=0,
    steadfastActive:false,steadfastTimer:null
  };
  clearSteadfastVisual();
  sec.levelTitle.textContent='第 '+k+' 关 · 炎魔';
  V430.resetEnemy();
  V430.resetSecretMs();
  sec.bonus.textContent='敌方加成：🛡+'+lines.bonus.hp+'%　🗡+'+lines.bonus.dmg+'%';
  const rawDps=5*(1+lines.bonus.dmg/100);
  const effDps=Math.max(0,rawDps-reduction);
  // v2.5.3：文案回到 v2.5.0 的带标签版本，窄屏由 ≤400px 媒体查询横排兜底
  if(sec.allyBonus) sec.allyBonus.textContent='我方加成：+'+(act.indexOf('spring')>=0?springHpPct(sklv.spring).toFixed(1):'0')+'%';
  if(sec.catBonus) sec.catBonus.textContent='🐈 猫猫加成：'+(reduction>0?('-'+Math.round(reduction/rawDps*100)+'%'):'+0%');
  sec.passive.textContent='🔥 炽热烈焰：-'+effDps.toFixed(1)+' / 秒';
  secretShow('battle');
  if(sec.pausePanel) sec.pausePanel.style.display='none'; // v2.2.7：重开时复位暂停面板
  if(sec.keyboard) sec.keyboard.style.display='';
  if(sec.problem) sec.problem.style.visibility='';
  if(sec.input) sec.input.style.visibility='';
  secretInitKeyboard();
  secretUpdateHP();
  secretNextProblem();
  if(secretTick) clearInterval(secretTick);
  secretTick=setInterval(()=>secretBurn(Guard.splitMult()),100);   // v1.1.0 分屏时灼烧×4
  AudioSys.music('secret');                       // v2.5.0：秘境背景音乐
}
// 不屈意志：进入 5 秒不死状态（血条保持 0，角色与猫发光闪烁）
function triggerSteadfast(){
  const s=secretState;
  if(!s||!s.steadfastReady||s.steadfastActive) return false;
  s.steadfastReady=false;
  s.steadfastActive=true;
  s.playerHP=0;
  if(sec.hero) sec.hero.classList.add('steadfast-glow');
  const bcat=document.getElementById('battleCat');
  if(bcat) bcat.classList.add('steadfast-glow');
  clearTimeout(s.steadfastTimer);
  const durMs=Math.max(500,steadfastDur((s.sklv&&s.sklv.steadfast)||1)*1000);
  s.steadfastTimer=setTimeout(()=>{
    // 持续时间到仍未回血 → 死亡
    if(s==secretState && s.steadfastActive && s.active){
      s.steadfastActive=false;
      clearSteadfastVisual();
      secretFinish(false);
    }
  },durMs);
  return true;
}
function clearSteadfastVisual(){
  if(sec&&sec.hero) sec.hero.classList.remove('steadfast-glow');
  const bcat=document.getElementById('battleCat');
  if(bcat) bcat.classList.remove('steadfast-glow');
}
// 恢复 250 血（答对时），若处于不屈意志则解除保护继续游戏
function recoverFromSteadfast(){
  const s=secretState;
  if(!s||!s.steadfastActive) return;
  s.steadfastActive=false;
  clearTimeout(s.steadfastTimer);
  clearSteadfastVisual();
}
function secretBurn(mult){
  const s=secretState;
  if(!s||!s.active||s.paused) return; // v2.2.7：暂停期间停止灼烧
  mult=mult||1;                                       // 默认1，兼容历史直调
  if(s.steadfastActive){ secretUpdateHP(); return; }   // 不屈意志期间灼烧不致死，血维持0
  // v3.0.0 集束炸弹：每 0.1 秒结算一次弹片伤害，多层叠加
  if(s.clusterStacks&&s.clusterStacks.length){
    let dot=0;
    for(const st of s.clusterStacks){ if(st.n>0){ dot+=st.shard; st.n--; } }
    s.clusterStacks=s.clusterStacks.filter(x=>x.n>0);
    if(dot>0){
      s.enemyHP=Math.max(0,s.enemyHP-dot);
      secretUpdateHP();
      if(s.enemyHP<=0){ s.clusterStacks=[]; V430.enemyShatter('monsterFighter',function(){ secretFinish(true); }); return; }
    }
  }
  const rawDps=5*(1+s.lines.bonus.dmg/100);
  const dps=Math.max(0,rawDps-s.burnReduction);
  s.playerHP=Math.max(0,s.playerHP-dps*0.1*mult);
  secretUpdateHP();
  if(s.playerHP<=0){
    // 生命归零：先看不屈意志能否触发
    if(!triggerSteadfast()) secretFinish(false);
  }
}
// 算式强制单行：按中间区域实际宽度自动缩放字号，避免长算式折行
function secretFitProblem(){
  fitProblemLine(sec.problem,10);              // v2.1.0：统一走单行自适应，仍保留秘境两侧安全间距
}
function secretNextProblem(){
  const s=secretState;
  if(!s||!s.active) return;
  // v2.2.7：暂停已就绪时，在切下一题的瞬间才真正暂停，不提前透题
  if(s.pauseArmed && s.idx>0){ secretApplyPause(); return; }
  s.idx++;
  // v2.5.0：普通/困难不连续出同一道题
  let q=generateSecretProblem(s.level,s.idx,s.noSpecial);
  for(let t=0;t<24 && s.qPrevText===q.text;t++) q=generateSecretProblem(s.level,s.idx,s.noSpecial);
  s.qPrevText=q.text;
  s.q=q; s.qStart=performance.now(); s.input='';
  sec.input.textContent=' ';
  sec.problem.innerHTML=q.text.replace(/🔥/g,'<span class="fire">🔥</span>');
  secretFitProblem();
  sec.hints.textContent=(q.hints&&q.hints.length)
    ? '提示：'+q.hints.map((h,i)=>['①','②','③','④'][i]+secretDigitName(h.p)+'位是'+h.v).join('　')
    : '';
  s.locked=false;
}
function secretUpdateHP(){
  const s=secretState; if(!s) return;
  const maxHP=s.maxHP||1000;
  sec.heroFill.style.width=Math.max(0,s.playerHP/maxHP*100)+'%';
  sec.heroText.textContent=Math.ceil(s.playerHP)+' / '+maxHP;
  sec.monFill.style.width=Math.max(0,s.enemyHP/s.enemyMax*100)+'%';
  sec.monText.textContent=Math.ceil(s.enemyHP)+' / '+s.enemyMax;
  V430.secretMilestone(s.enemyHP,s.enemyMax);
  sec.score.textContent=Math.round(s.score)+' 分';
}
// 抛体运动：x=x0+vx·t，y=y0+vy·t+½gt²（g 向下），在 T 秒命中目标
function secretThrow(fromId,toId,icon,dmg,color,onHit){
  // v2.2.6 调试钩子：自动答题时跳过 0.62 秒投弹动画，直接结算命中
  if(typeof debugFastMode!=='undefined' && debugFastMode && typeof onHit==='function'){ onHit(); return; }
  const a=document.getElementById(fromId).getBoundingClientRect();
  const b=document.getElementById(toId).getBoundingClientRect();
  const x0=a.left+a.width/2,y0=a.top+a.height/2;
  const x1=b.left+b.width/2,y1=b.top+b.height/2;
  const el=document.createElement('div');
  el.className='projectile';el.textContent=icon;
  el.style.left=x0+'px';el.style.top=y0+'px';
  document.body.appendChild(el);
  const T=0.62,G=1500;
  const vx=(x1-x0)/T, vy=(y1-y0-0.5*G*T*T)/T;
  const t0=performance.now();
  function frame(now){
    const t=(now-t0)/1000;
    if(t>=T){
      el.remove();
      const r=document.getElementById(toId).getBoundingClientRect();
      if(dmg!==null && dmg!==undefined){
        const f=document.createElement('div');
        f.className='dmg-float';f.textContent='-'+Math.round(dmg);f.style.color=color;
        f.style.left=(r.left+r.width/2)+'px';f.style.top=r.top+'px';
        document.body.appendChild(f);
        setTimeout(()=>f.remove(),1000);
      }
      const target=document.getElementById(toId);
      target.classList.remove('hit-flash');void target.offsetWidth;target.classList.add('hit-flash');
      if(onHit) onHit();
      return;
    }
    el.style.left=(x0+vx*t)+'px';
    el.style.top=(y0+vy*t+0.5*G*t*t)+'px';
    el.style.transform='translate(-50%,-50%) rotate('+(t/T*720)+'deg)';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function secretSubmit(){
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused||!s.input) return;
  s.locked=true;
  countQuestion();
  const elapsed=(performance.now()-s.qStart)/1000;
  let correct=false;
  try{ correct=(BigInt(s.input)===BigInt(s.q.answer)); }catch(e){}
  if(correct){
    s.score+=1000/(3+elapsed);              // 仅答对计分，答错 0 分
    s.correct++;
    // 不屈意志期间答对：恢复 250 血、解除保护、继续游戏
    if(s.steadfastActive){
      recoverFromSteadfast();
      s.playerHP=250;
    }else{
      s.playerHP=Math.min(s.maxHP||1000,s.playerHP+250);   // 与投弹同时回血
    }
    secretUpdateHP();
    secretThrow('heroFighter','monsterFighter','💣',500,'#ffd54f',()=>{
      s.enemyHP=Math.max(0,s.enemyHP-500);
      // 带集束炸弹：命中后再挂 3 秒弹片（30 跳 × 0.1 秒），多颗叠加
      if(s.act&&s.act.indexOf('cluster')>=0){
        s.clusterStacks=s.clusterStacks||[];
        s.clusterStacks.push({n:30,shard:clusterShard((s.sklv&&s.sklv.cluster)||1)});
      }
      secretUpdateHP();
      if(s.enemyHP<=0){ s.clusterStacks=[]; V430.enemyShatter('monsterFighter',function(){ secretFinish(true); }); return; }
      secretNextProblem();
    });
  }else{
    s.wrong++;
    const dmg=200*(1+s.lines.bonus.dmg/100);
    secretThrow('monsterFighter','heroFighter','🔪',dmg,'#ff6b6b',()=>{
      // 硬核护盾：本局第一次挨刀按百分比减伤（优先于不屈意志判定）
      if(s.shieldReady){
        s.shieldReady=false;
        const pct=shieldPct((s.sklv&&s.sklv.shield)||1);
        const real=dmg*(1-pct/100);
        if(sec.hero){ sec.hero.classList.remove('shield-flash'); void sec.hero.offsetWidth; sec.hero.classList.add('shield-flash'); }
        s.playerHP=Math.max(0,s.playerHP-real);
        secretUpdateHP();
        if(s.playerHP<=0){
          if(triggerSteadfast()){ secretNextProblem(); }else{ secretFinish(false); }
          return;
        }
        secretNextProblem();
        return;
      }
      // 不屈意志期间挨刀 → 依旧死亡
      if(s.steadfastActive){
        s.steadfastActive=false;
        clearTimeout(s.steadfastTimer);
        clearSteadfastVisual();
        secretFinish(false);
        return;
      }
      s.playerHP=Math.max(0,s.playerHP-dmg);
      secretUpdateHP();
      if(s.playerHP<=0){
        // 挨刀归零也触发不屈意志；若无则直接失败
        // v8.5 修复：触发成功后必须解锁并出下一题（secretNextProblem 是唯一 s.locked=false 处），
        // 否则提交时置的 s.locked=true 永远不解除，玩家无法答题只能等 5 秒 timer 死亡
        if(triggerSteadfast()){
          secretNextProblem();
        }else{
          secretFinish(false);
        }
        return;
      }
      secretNextProblem();
    });
  }
  sec.score.textContent=Math.round(s.score)+' 分';
}
function secretFinish(win){
  const s=secretState;
  if(!s||!s.active) return;
  s.active=false;
  s.steadfastActive=false;
  clearTimeout(s.steadfastTimer);
  clearSteadfastVisual();
  clearInterval(secretTick);
  Guard.onGameEnd();                       // v1.1.0：清除防外挂活跃标记
  const final=Math.round(s.score);
  const stars=win?secretStarsFor(final,s.lines):0;
  let keyGot=0;
  if(win){
    const saves=loadSecretSaves();
    const cur=saves[s.level]||{best:0,stars:0};
    saves[s.level]={best:Math.max(cur.best,final),stars:Math.max(cur.stars,stars)};
    saveSecretSaves(saves);
    keyGot=claimSecretKey(s.level);          // v8.0：40关起每关首次通关发1钥匙
  }
  window._lastKeyGot=keyGot;
  sec.rTitle.textContent=win?'讨伐成功':'讨伐失败';
  sec.rTitle.className='sr-title'+(win?'':' lose');
  if(sec.rLevel) sec.rLevel.textContent='第 '+s.level+' 关';   // v3.1.4：结算标题下显示关卡
  sec.rStars.innerHTML=secretStarHTML(stars);
  const used=((Date.now()-s.startedAt)/1000).toFixed(1);
  sec.rStats.innerHTML='本次得分：<b>'+final+'</b><br>答对 '+s.correct+' 题 · 答错 '+s.wrong+' 题 · 用时 '+used+' 秒'
    +(keyGot?'<br><span style="color:#ffe680;">🗝️ 首次通关奖励：钥匙 +1</span>':'');
  sec.rLines.innerHTML='⭐ '+s.lines.minScore.toFixed(0)+' 分　⭐⭐ '+s.lines.twoScore.toFixed(0)+' 分　⭐⭐⭐ '+s.lines.maxScore.toFixed(0)+' 分<br>妖怪血量 '+s.enemyMax+' · 需 '+s.lines.need+' 个炸弹'+(win?'':'（未通关不计成绩）');
  secretShow('result');
}
/* v2.2.7：秘境暂停 / 继续 / 暂停中退出 */
function secretApplyPause(force){
  const s=secretState;
  if(!s||!s.active||s.paused) return;
  AudioSys.sfx('click');
  s.pauseImmediate=!!force; s.pauseLifeBefore=s.playerHP;
  s.paused=true;s.pauseArmed=false;
  if(sec.pauseBtn) sec.pauseBtn.classList.remove('armed');
  clearInterval(secretTick); secretTick=null;
  if(sec.keyboard) sec.keyboard.style.display='none';
  if(sec.problem) sec.problem.style.visibility='hidden';
  if(sec.input) sec.input.style.visibility='hidden';
  if(sec.pausePanel) sec.pausePanel.style.display='flex';
  if(typeof Guard!=='undefined') Guard.onGameEnd();
}
function secretResume(){
  const s=secretState;
  if(!s||!s.active||!s.paused) return;
  AudioSys.sfx('click');
  s.paused=false;
  if(sec.pausePanel) sec.pausePanel.style.display='none';
  if(sec.keyboard) sec.keyboard.style.display='';
  if(sec.problem) sec.problem.style.visibility='';
  if(sec.input) sec.input.style.visibility='';
  // v2.5.0：立即暂停——同关同题，回来扣 25% 血（保底 1%，不足 1% 不扣）
  if(s.pauseImmediate && settings.pauseNow){
    /* v4.5.4：暂停罚血按"当前血量"扣 250。旧版用暂停瞬间快照 pauseLifeBefore，
       暂停中挨的刀不算数——-640 后继续反而 +390 的逆天 bug 就是它 */
    if(s.playerHP>=10) s.playerHP=Math.max(10,s.playerHP-250);
    secretUpdateHP();
    if(s.playerHP<=0){ secretFinish(false); s.pauseImmediate=false; return; }
  }else{
    secretNextProblem();
  }
  s.pauseImmediate=false;
  if(secretTick) clearInterval(secretTick);
  secretTick=setInterval(()=>secretBurn(Guard.splitMult()),100);
}
function hideOpTip(){ const t=document.getElementById('opTip'); if(t) t.classList.remove('show'); }
function secretExit(){
  const s=secretState;
  hideOpTip();                                   // v3.0.0：已经退出就别再提示「做完这题再休息」
  if(s){ s.active=false;s.paused=false;s.pauseArmed=false;clearTimeout(s.steadfastTimer); }
  clearInterval(secretTick); secretTick=null;
  clearSteadfastVisual();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  secretShow('select');
}
if(sec.pauseBtn) sec.pauseBtn.addEventListener('click',()=>{
  const s=secretState;
  if(!s||!s.active||s.paused) return;
  if(settings.pauseNow){ secretApplyPause(true); return; }
  s.pauseArmed=!s.pauseArmed;
  sec.pauseBtn.classList.toggle('armed',s.pauseArmed);
  if(s.pauseArmed) showOpTip(sec.pauseBtn,PAUSE_NOTE);
});
const secretResumeBtn=document.getElementById('secretResumeBtn');
if(secretResumeBtn) secretResumeBtn.addEventListener('click',secretResume);
const secretPauseQuitBtn=document.getElementById('secretPauseQuitBtn');
if(secretPauseQuitBtn) secretPauseQuitBtn.addEventListener('click',secretExit);
document.getElementById('modeSecret').addEventListener('click',()=>secretShow('select'));
document.getElementById('secretBackMenu').addEventListener('click',()=>secretShow('menu'));
document.getElementById('secretBackList').addEventListener('click',(e)=>{
  hideOpTip();                            // v3.0.0：直接退出，不再提示「做完这题再休息」
  if(secretState){ secretState.active=false; secretState.paused=false; secretState.pauseArmed=false; clearTimeout(secretState.steadfastTimer); }
  clearInterval(secretTick);
  clearSteadfastVisual();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  secretShow('select');
});
document.getElementById('secretRetryBtn').addEventListener('click',()=>secretStartLevel(secretState.level));
document.getElementById('secretResultBack').addEventListener('click',()=>secretShow('select'));
document.addEventListener('keydown',(e)=>{
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不响应键盘
  const k=e.key;
  if(k>='0'&&k<='9') secretKey(k);
  else if(k==='Backspace'||k==='Delete'){ e.preventDefault(); secretKey('删除'); }
  else if(k==='Enter') secretKey('提交');
});

