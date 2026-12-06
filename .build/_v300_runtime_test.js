/* v3.0.0 运行时自检：加载后跑一遍关键路径，把结果写进 #T */
window.addEventListener('load',function(){
  setTimeout(async function(){
    const out={};
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const T=(k,v)=>{ out[k]=v; };
    try{
      T('errs0',(window.__errs||[]).slice());
      T('nSkill',SKILL_DEFS.length);
      T('stead',[1,2,4,30,31,89,90].map(steadfastDur));
      T('shield',[1,16,17,30,31,40,116,130].map(shieldPct));
      T('shard',[1,2,30,31,32,33].map(clusterShard));
      T('clone',[1,2,30,31,90,92].map(cloneDur));
      T('cardCost',[1,6,7,13,14,16,19,20,29,30,50,100,120].map(skillCardCost));
      T('upCost20',skillUpCost(20));

      let v7=loadV7();
      T('defaultSkills',Object.keys(v7.skills).length);
      v7.sv=1; v7.petLevel=64; v7.coins=100000; v7.crystals=500;
      SKILL_DEFS.forEach(d=>{ v7.skills[d.id]={own:true,lv:30}; v7.cards[d.id]=999; });
      v7.uni=50; v7.skillOn=['spring','steadfast','shield','cluster']; v7.gifts=[]; v7.qa=0;
      saveV7(v7);
      T('giftBonus64',giftBonus());

      const stat={};
      for(let i=0;i<400;i++){
        giftItems().forEach(it=>{
          const k=it.kind; stat[k]=stat[k]||{min:1e9,max:0};
          stat[k].min=Math.min(stat[k].min,it.n); stat[k].max=Math.max(stat[k].max,it.n);
        });
      }
      T('giftStat',stat);

      const tiers={};
      for(let i=0;i<7000;i++){ const n=giftPickTier(7,9); tiers[n]=(tiers[n]||0)+1; }
      T('tiers',tiers);

      const l61=secretStarLines(61);
      T('star61',{hp:l61.enemyHP,need:l61.need,max:l61.maxScore,min:l61.minScore,two:l61.twoScore});

      // 礼盒流程
      T('addBox1',giftAddBox());
      T('slots1',giftSlots().length);
      const beforeCoins=loadV7().coins;
      T('unlockStart',giftStartUnlock(0));
      T('stUnlock',giftSlots()[0].st);
      giftAddBox(); giftAddBox();
      T('slots3',giftSlots().length);
      T('addBox4',giftAddBox());
      T('secondUnlock',giftStartUnlock(1));
      const rIns=giftInstantUnlock(0);
      T('instant',rIns);
      T('coinsSpent',beforeCoins-loadV7().coins);
      T('stReady',giftSlots()[0].st);

      // 开箱动画
      openGiftBox(0);
      T('overlayOn',document.getElementById('giftOpen').style.display);
      T('slotsAfterOpen',giftSlots().length);
      const stage=document.querySelector('.go-stage');
      stage.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      await sleep(760);
      T('card1',document.getElementById('goCard').classList.contains('show'));
      for(let i=0;i<8;i++){ stage.dispatchEvent(new MouseEvent('click',{bubbles:true})); await sleep(70); }
      T('summaryShown',document.getElementById('goSummary').style.display);
      T('sumRows',document.querySelectorAll('#goSumList .go-sum-row').length);
      closeGiftOpen();
      T('overlayOff',document.getElementById('giftOpen').style.display);

      // 30 题一个礼盒
      const g0=giftSlots().length;
      for(let i=0;i<30;i++) countQuestion();
      T('qaBox',giftSlots().length-g0);

      // 技能升级
      const lv0=loadV7().skills.spring.lv;
      const ur=skillUpgrade('spring');
      T('upgrade',{ok:ur.ok,before:lv0,after:loadV7().skills.spring.lv});

      // 宠物页渲染
      secretShow('pet');
      T('petDisplay',document.getElementById('petScreen').style.display);
      T('skillRows',document.querySelectorAll('#skillList .skill-item').length);
      T('giftSlotsDom',document.querySelectorAll('#giftSlots .gift-slot').length);
      petTab('skill');
      T('skillPaneOn',document.getElementById('skillPane').style.display);
      petTab('gift');

      // 秘境：技能生效
      secretStartLevel(1);
      T('secMaxHP',secretState.maxHP);
      T('secAct',secretState.act);
      T('secShield',secretState.shieldReady);
      T('secHpText',document.getElementById('heroHpText').textContent);
      secretState.input=String(secretState.q.answer);
      secretSubmit();
      await sleep(1000);
      T('clusterStacks',(secretState.clusterStacks||[]).length);
      T('enemyHp',Math.round(secretState.enemyHP));
      secretExit();

      // 终极：多技能 + 克隆体
      const v7b=loadV7();
      v7b.skillOn=['spring','clone','autumn'];
      v7b.skills.spring.lv=30; v7b.skills.clone.lv=1; v7b.skills.autumn.lv=10;
      saveV7(v7b);
      ultStart(false);
      T('ultMaxLife',ultState.maxLife);
      T('ultAct',ultState.act);
      T('cloneBtnShow',document.getElementById('ultCloneBtn').style.display);
      T('cloneBoostBefore',ultCloneBoost(ultState));
      ultUseClone(false);
      T('cloneAlive',ultState.cloneAlive);
      T('cloneLeft',ultState.cloneLeft);
      T('cloneBoost',ultCloneBoost(ultState));
      T('cloneTimer',document.getElementById('ultCloneTimer').textContent);
      ultState.paused=true;                    // 停住 tick，避免测试期间掉血
      ultFinish();

      // 设置面板
      T('fontMinMax',[document.getElementById('setFontScale').min,document.getElementById('setFontScale').max]);
      T('modelMinMax',[document.getElementById('setModelScale').min,document.getElementById('setModelScale').max]);
      T('voiceRow',!!document.getElementById('setVoiceVol'));
      const pb=document.getElementById('pauseBtn').getBoundingClientRect();
      T('pauseBox',[Math.round(pb.width),Math.round(pb.height)]);

      T('errs',(window.__errs||[]).slice());
    }catch(e){
      out.fatal=String(e&&e.stack||e);
      out.errs=(window.__errs||[]).slice();
    }
    const d=document.createElement('div');
    d.id='T';
    d.textContent='TESTRESULT'+JSON.stringify(out);
    document.body.appendChild(d);
  },600);
});
