window.addEventListener('load',function(){
  setTimeout(async function(){
    debugFastMode=true; const out={}; const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const T=(k,v)=>out[k]=v;
    try{
      let v7=loadV7();
      v7.sv=1; v7.petLevel=64; v7.coins=100000; v7.crystals=500;
      SKILL_DEFS.forEach(d=>{ v7.skills[d.id]={own:true,lv:30}; v7.cards[d.id]=0; });
      v7.uni=0; v7.skillOn=['cluster','shield','steadfast']; v7.gifts=[]; v7.qa=0;
      saveV7(v7);
      const l=secretStarLines(61);
      T('needCluster',l.need); T('maxCluster',l.maxScore); T('hp61',l.enemyHP);

      secretStartLevel(61);
      T('maxHP',secretState.maxHP);
      T('enemyMax',secretState.enemyMax);
      T('act',secretState.act);
      secretState.input=String(secretState.q.answer);
      secretSubmit();
      await sleep(900);
      T('stacks',(secretState.clusterStacks||[]).map(x=>x.n));
      T('enemyAfterBomb',Math.round(secretState.enemyHP));
      await sleep(500);
      T('enemyAfterDot',Math.round(secretState.enemyHP));
      secretExit();

      // 护盾：第一刀只吃 11.6%
      const v7b=loadV7(); v7b.skillOn=['shield']; v7b.skills.shield.lv=30; saveV7(v7b);
      secretStartLevel(1);
      const hp0=secretState.playerHP;
      secretState.input='999999999';
      secretSubmit();
      await sleep(900);
      T('shieldHp',{before:hp0,after:Math.round(secretState.playerHP*10)/10,expect:Math.round((hp0-200*(1-0.884))*10)/10});
      T('shieldUsed',secretState.shieldReady);
      secretExit();

      // 不屈时长
      const v7c=loadV7(); v7c.skillOn=['steadfast']; v7c.skills.steadfast.lv=1; saveV7(v7c);
      secretStartLevel(1);
      secretState.playerHP=1;
      secretState.input='999999999';
      secretSubmit();
      await sleep(900);
      T('steadActive',secretState.steadfastActive);
      T('steadDurL1',steadfastDur(1));
      secretExit();

      T('errs',(window.__errs||[]).slice());
    }catch(e){ out.fatal=String(e&&e.stack||e); }
    const d=document.createElement('div'); d.id='T2';
    d.textContent='TEST2'+JSON.stringify(out);
    document.body.appendChild(d);
  },500);
});
