const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS '+label);
  s=s.replace(a,b); console.log('ok',label);
}

/* 1) 星级分数线：带集束炸弹时按实际所需炸弹数重算 */
rep(`function secretStarLines(k){
  const b=secretBonuses(k);
  const enemyHP=Math.round(1000*(1+b.hp/100));
  const need=Math.ceil(enemyHP/500);`,
`/* v3.0.0：带集束炸弹时，一颗炸弹的总伤害 = 500 + 弹片×30，分数线按实际所需炸弹数重算 */
function secretBombDamage(){
  const ids=activeSkillIds('secret');
  if(ids.indexOf('cluster')>=0) return 500+clusterShard(skLv('cluster'))*30;
  return 500;
}
function secretStarLines(k){
  const b=secretBonuses(k);
  const enemyHP=Math.round(1000*(1+b.hp/100));
  const need=Math.ceil(enemyHP/secretBombDamage());`,'star lines');

/* 2) 开局快照：技能 + 生命上限 */
rep(`  const v7=loadV7();
  const lv=v7.petLevel;
  const reduction=moodBurnReduction(lv);
  secretState={
    level:k,active:true,locked:false,input:'',idx:0,paused:false,pauseArmed:false, // v2.2.7 暂停支持
    playerHP:1000,enemyHP:lines.enemyHP,enemyMax:lines.enemyHP,
    score:0,correct:0,wrong:0,qStart:0,q:null,
    noSpecial:{v:0},lines:lines,startedAt:Date.now(),
    levelSnapshot:lv,burnReduction:reduction,
    steadfastReady:hasSteadfast(lv),   // 不屈意志：20级解锁，本局可用一次
    shieldReady:hasHardShield(lv),     // 硬核护盾：30级解锁，本局首次挨刀免伤
    steadfastActive:false,steadfastTimer:null
  };`,
`  const v7=loadV7();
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
  };`,'secret start');

/* 3) 我方加成显示 */
rep(`  if(sec.allyBonus) sec.allyBonus.textContent='我方加成：+0%';`,
`  if(sec.allyBonus) sec.allyBonus.textContent='我方加成：+'+(act.indexOf('spring')>=0?springHpPct(sklv.spring).toFixed(1):'0')+'%';`,'ally text');

/* 4) 血量显示按上限 */
rep(`  sec.heroFill.style.width=Math.max(0,s.playerHP/1000*100)+'%';
  sec.heroText.textContent=Math.ceil(s.playerHP)+' / 1000';`,
`  const maxHP=s.maxHP||1000;
  sec.heroFill.style.width=Math.max(0,s.playerHP/maxHP*100)+'%';
  sec.heroText.textContent=Math.ceil(s.playerHP)+' / '+maxHP;`,'hp render');

/* 5) 不屈意志时长 */
rep(`  clearTimeout(s.steadfastTimer);
  s.steadfastTimer=setTimeout(()=>{
    // 5 秒到仍未回血 → 死亡
    if(s==secretState && s.steadfastActive && s.active){
      s.steadfastActive=false;
      clearSteadfastVisual();
      secretFinish(false);
    }
  },5000);`,
`  clearTimeout(s.steadfastTimer);
  const durMs=Math.max(500,steadfastDur((s.sklv&&s.sklv.steadfast)||1)*1000);
  s.steadfastTimer=setTimeout(()=>{
    // 持续时间到仍未回血 → 死亡
    if(s==secretState && s.steadfastActive && s.active){
      s.steadfastActive=false;
      clearSteadfastVisual();
      secretFinish(false);
    }
  },durMs);`,'steadfast dur');

/* 6) 灼烧 tick 里叠加弹片伤害 */
rep(`  if(s.steadfastActive){ secretUpdateHP(); return; }   // 不屈意志期间灼烧不致死，血维持0
  const rawDps=5*(1+s.lines.bonus.dmg/100);`,
`  if(s.steadfastActive){ secretUpdateHP(); return; }   // 不屈意志期间灼烧不致死，血维持0
  // v3.0.0 集束炸弹：每 0.1 秒结算一次弹片伤害，多层叠加
  if(s.clusterStacks&&s.clusterStacks.length){
    let dot=0;
    for(const st of s.clusterStacks){ if(st.n>0){ dot+=st.shard; st.n--; } }
    s.clusterStacks=s.clusterStacks.filter(x=>x.n>0);
    if(dot>0){
      s.enemyHP=Math.max(0,s.enemyHP-dot);
      secretUpdateHP();
      if(s.enemyHP<=0){ s.clusterStacks=[]; secretFinish(true); return; }
    }
  }
  const rawDps=5*(1+s.lines.bonus.dmg/100);`,'cluster tick');

/* 7) 答对：回血上限 + 炸弹弹片 */
rep(`      s.playerHP=Math.min(1000,s.playerHP+250);   // 与投弹同时回血
    }
    secretUpdateHP();
    secretThrow('heroFighter','monsterFighter','💣',500,'#ffd54f',()=>{
      s.enemyHP=Math.max(0,s.enemyHP-500);
      secretUpdateHP();
      if(s.enemyHP<=0){ secretFinish(true); return; }
      secretNextProblem();
    });`,
`      s.playerHP=Math.min(s.maxHP||1000,s.playerHP+250);   // 与投弹同时回血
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
      if(s.enemyHP<=0){ s.clusterStacks=[]; secretFinish(true); return; }
      secretNextProblem();
    });`,'bomb cluster');

/* 8) 护盾：按百分比挡第一刀 */
rep(`      // 硬核护盾：本局第一次挨刀免伤（优先于不屈意志判定）
      if(s.shieldReady){
        s.shieldReady=false;
        if(sec.hero){ sec.hero.classList.remove('shield-flash'); void sec.hero.offsetWidth; sec.hero.classList.add('shield-flash'); }
        secretNextProblem();
        return;
      }`,
`      // 硬核护盾：本局第一次挨刀按百分比减伤（优先于不屈意志判定）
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
      }`,'shield pct');

/* 9) 防作弊：血上限按实际 maxHP */
rep(`      if(!isFinite(secretState.playerHP)||secretState.playerHP>1000.5) addSignal('hpRange');`,
`      if(!isFinite(secretState.playerHP)||secretState.playerHP>(secretState.maxHP||1000)+0.5) addSignal('hpRange');`,'secret hp guard');

rep(`      if(!isFinite(ultState.hp)||ultState.hp>ULT_MAX_LIFE+0.5) addSignal('hpRange');`,
`      if(!isFinite(ultState.hp)||ultState.hp>ultMaxLife(ultState)+0.5) addSignal('hpRange');`,'ult hp guard');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
