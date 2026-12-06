const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS '+label);
  s=s.replace(a,b); console.log('ok',label);
}

/* 1) 技能判定助手 + 伤害函数 */
rep(`/* v2.0.0 技能作用于终极挑战：凛冽寒风减敌方加成，悉心保养减每秒掉血，黄牌锁血 */
function ultEffectiveBonus(s){
  const base=ultEnemyBonus(s.stage);
  if(s.skill==='winter') return base-winterIceReduce(s.skillLevel)*s.iceUsed;
  return base;
}
function ultCurrentDps(s){
  if(!s||s.lockedQuestion) return 0;
  const raw=5*(1+ultEffectiveBonus(s)/100);
  const reduce=(s.skill==='summer')?summerReduce(s.skillLevel):0;
  return Math.max(0,raw-reduce);
}`,
`/* v3.0.0：终极挑战可同时生效多个技能，判定统一走 ultHas / ultLv */
function ultHas(s,id){ return !!(s&&s.act&&s.act.indexOf(id)>=0); }
function ultLv(s,id){ return Math.max(1,Math.floor(Number(s&&s.sklv&&s.sklv[id])||1)); }
/* 凛冽寒风减敌方加成，悉心保养减每秒掉血，黄牌锁血 */
function ultEffectiveBonus(s){
  const base=ultEnemyBonus(s.stage);
  if(ultHas(s,'winter')) return base-winterIceReduce(ultLv(s,'winter'))*s.iceUsed;
  return base;
}
function ultCurrentDps(s){
  if(!s||s.lockedQuestion) return 0;
  const raw=5*(1+ultEffectiveBonus(s)/100);
  const reduce=ultHas(s,'summer')?summerReduce(ultLv(s,'summer')):0;
  return Math.max(0,raw-reduce);
}
/* 克隆体与本体同时在场时，蓝条（及黄条）速率翻倍 */
function ultCloneBoost(s){
  return (s&&s.cloneAlive&&!s.heroDead&&s.hp>0)?2:1;
}`,'ult helpers');

/* 2) ultStart 技能快照 */
rep(`  // v2.0.0：赛季技能按开局时锁定，仅宠物≥15级生效
  const si=seasonInfo();
  const skill=si.unlocked?si.id:null;
  const skillLevel=si.unlocked?si.level:0;
  const seasonKey=si.key;
  const maxLife=ULT_MAX_LIFE*(skill==='spring'?(1+springHpPct(skillLevel)/100):1);
  ultState={
    stage:saved?saved.stage:1,
    hp:saved?saved.hp:maxLife,
    ice:saved?saved.ice:0,
    blue:saved?saved.blue:0,
    skill:saved?(saved.skill||skill):skill,
    skillLevel:saved?(saved.skillLevel||skillLevel):skillLevel,
    seasonKey:saved?(saved.seasonKey||seasonKey):seasonKey,
    maxLife:saved?(saved.maxLife||maxLife):maxLife,`,
`  // v3.0.0：技能在开局时锁定（可同时多个，赛季已废除）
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
    maxLife:saved?(saved.maxLife||maxLife):maxLife,`,'ultStart snapshot');

/* 3) 开局显示黄条 / 克隆按钮 */
rep(`  if(ultYellowBtn) ultYellowBtn.style.display=(ultState.skill==='autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=(ultState.skill==='autumn')?'flex':'none';`,
`  if(ultYellowBtn) ultYellowBtn.style.display=ultHas(ultState,'autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=ultHas(ultState,'autumn')?'flex':'none';
  if(ultCloneBtn) ultCloneBtn.style.display=ultHas(ultState,'clone')?'':'none';`,'ultStart yellow');

/* 4) 冰 / 黄牌使用 */
rep(`  if(s.skill==='winter'){
    s.iceUsed++;`,
`  if(ultHas(s,'winter')){
    s.iceUsed++;`,'ice use');

rep(`  if(s.skill!=='autumn'||s.yellowCharges<=0) return;`,
`  if(!ultHas(s,'autumn')||s.yellowCharges<=0) return;`,'yellow use');

/* 5) tick：克隆计时 / 自动触发 / 双亡结束 */
rep(`function ultUltTick(){
  const s=ultState;
  if(!s||!s.active||s.paused) return;
  const dps=ultCurrentDps(s);
  s.hp=Math.max(0,s.hp-dps*0.1*(typeof Guard!=='undefined'?Guard.splitMult():1));
  if(s.hp<=0){ ultFinish(); return; }
  ultRender();
}`,
`function ultUltTick(){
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
  if(ultHas(s,'clone')&&!s.cloneUsed&&!s.heroDead&&s.hp>0&&s.hp<=s.maxLife*0.3) ultUseClone(true);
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
}`,'ultTick clone');

/* 6) 提交：蓝条 / 黄条翻倍 */
rep(`      const blueBoost=(s.skill==='winter')?1+winterBlueRate(s.skillLevel)/100:1;
      s.blue+=baseGain*blueBoost;`,
`      const blueBoost=(ultHas(s,'winter')?1+winterBlueRate(ultLv(s,'winter'))/100:1)*ultCloneBoost(s);
      s.blue+=baseGain*blueBoost;`,'blue gain');

rep(`      if(s.skill==='autumn'){
        s.yellow+=baseGain*autumnRate(s.skillLevel)/100;`,
`      if(ultHas(s,'autumn')){
        s.yellow+=baseGain*autumnRate(ultLv(s,'autumn'))/100*ultCloneBoost(s);`,'yellow gain');

/* 7) 渲染：加成信息 / 黄条 / 克隆 */
rep(`  if(ultAllyBonus){
    ultAllyBonus.style.display=s.skill==='spring'?'':'none';
    if(s.skill==='spring') ultAllyBonus.textContent='我方加成：+'+springHpPct(s.skillLevel).toFixed(1)+'%';
  }
  if(ultCatReduction){
    ultCatReduction.style.display=s.skill==='summer'?'':'none';
    if(s.skill==='summer') ultCatReduction.textContent='🐈 减免：-'+summerReduce(s.skillLevel).toFixed(2)+'/秒';
  }
  if(ultYellowWrap){
    ultYellowWrap.style.display=s.skill==='autumn'?'flex':'none';
    if(s.skill==='autumn'){`,
`  if(ultAllyBonus){
    ultAllyBonus.style.display=ultHas(s,'spring')?'':'none';
    if(ultHas(s,'spring')) ultAllyBonus.textContent='我方加成：+'+springHpPct(ultLv(s,'spring')).toFixed(1)+'%';
  }
  if(ultCatReduction){
    ultCatReduction.style.display=ultHas(s,'summer')?'':'none';
    if(ultHas(s,'summer')) ultCatReduction.textContent='🐈 减免：-'+summerReduce(ultLv(s,'summer')).toFixed(2)+'/秒';
  }
  if(ultYellowWrap){
    ultYellowWrap.style.display=ultHas(s,'autumn')?'flex':'none';
    if(ultHas(s,'autumn')){`,'render bonuses');

rep(`  if(ultYellowBtn) ultYellowBtn.disabled=!(s.skill==='autumn'&&s.yellowCharges>0);`,
`  if(ultYellowBtn) ultYellowBtn.disabled=!(ultHas(s,'autumn')&&s.yellowCharges>0);
  if(ultCloneBtn){
    ultCloneBtn.style.display=ultHas(s,'clone')?'':'none';
    ultCloneBtn.disabled=!(ultHas(s,'clone')&&!s.cloneUsed&&!s.heroDead);
    if(ultCloneCount) ultCloneCount.textContent=(s.cloneUsed&&!s.cloneAlive)?'✓':(s.cloneAlive?Math.ceil(s.cloneLeft)+'s':'1');
  }
  if(ultCloneFighter){
    const show=!!(s.cloneAlive||(s.cloneUsed&&!s.heroDead&&s.cloneLeft>0));
    ultCloneFighter.style.display=show?'flex':'none';
    if(show&&ultCloneTimer) ultCloneTimer.textContent=fmtClock(s.cloneLeft);
    ultCloneFighter.classList.toggle('gone',!s.cloneAlive);
  }`,'render clone');

/* 8) 继续游戏时恢复黄条 / 克隆显示 */
rep(`  if(ultYellowBtn) ultYellowBtn.style.display=(ultState.skill==='autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=(ultState.skill==='autumn')?'flex':'none';`,
`  if(ultYellowBtn) ultYellowBtn.style.display=ultHas(ultState,'autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=ultHas(ultState,'autumn')?'flex':'none';
  if(ultCloneBtn) ultCloneBtn.style.display=ultHas(ultState,'clone')?'':'none';`,'resume yellow');

/* 9) 暂停时隐藏克隆按钮 */
rep(`  if(ultYellowBtn) ultYellowBtn.style.display='none';
  if(ultSaveBtn) ultSaveBtn.style.display='none';`,
`  if(ultYellowBtn) ultYellowBtn.style.display='none';
  if(ultCloneBtn) ultCloneBtn.style.display='none';
  if(ultSaveBtn) ultSaveBtn.style.display='none';`,'pause hide clone');

/* 10) 存档字段 */
rep(`    skill:s.skill,skillLevel:s.skillLevel,seasonKey:s.seasonKey,maxLife:s.maxLife,iceUsed:s.iceUsed,`,
`    act:s.act,sklv:s.sklv,maxLife:s.maxLife,iceUsed:s.iceUsed,
    cloneUsed:s.cloneUsed,cloneAlive:s.cloneAlive,cloneLeft:s.cloneLeft,heroDead:s.heroDead,`,'save fields');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
