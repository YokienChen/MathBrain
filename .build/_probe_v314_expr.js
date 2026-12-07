(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await wait(300);
  const out={version:GAME_VERSION};

  const cat=document.getElementById('catBuddy');
  const cs=cat?getComputedStyle(cat):null;
  out.pet={pointer:cs?cs.pointerEvents:null,cursor:cs?cs.cursor:null};

  /* 触发「突破最高分」特效：10 关整，同时满足每 10 关，验证破纪录优先 */
  currentMode='calc'; currentDifficulty='hard';
  gameActive=true; answerLocked=false; currentAnswer=42n; currentInput='42';
  currentStage=10; streak=10; score=1001; bestScoreBeforeRun=1000; recordBroken=false; life=200; startTime=Date.now();
  checkAnswer();
  out.recordEffect={
    toast:document.getElementById('milestoneToast').textContent,
    rainbow:document.querySelectorAll('.star-particle.rainbow').length,
    stars:document.querySelectorAll('.star-particle').length,
    recordBroken:recordBroken,
    score:Math.round(score)
  };

  /* 结算：模式名 / 新纪录 / 无百分比 / BGM 停止 */
  score=123456; currentStage=88; bestScoreBeforeRun=1000;
  endGame();
  const nr=document.getElementById('newRecordRow');
  out.result={
    difficulty:document.getElementById('resultDifficulty').textContent,
    recordDisplay:nr?nr.style.display:null,
    recordText:nr?nr.textContent.trim():null,
    percentileRow:!!document.getElementById('percentileRow'),
    progressRow:!!document.getElementById('progressRow'),
    bgmMode:AudioSys.mode,
    bgmNode:!!AudioSys.bgmNode,
    bestSaved:JSON.parse(localStorage.getItem('mathbrain_best_score_v1')||'{}')
  };

  /* 秘境结算关卡号 */
  secretState={active:true,level:7,score:1234,lines:{minScore:100,twoScore:200,maxScore:300,need:3},
    correct:5,wrong:1,enemyMax:1000,startedAt:Date.now(),sklv:{},steadfastActive:false};
  secretFinish(true);
  out.secret={title:document.getElementById('secretResultTitle').textContent,
    level:document.getElementById('secretResultLevel').textContent};

  /* 终极：克隆体渐变 id 去重 + 盾牌 fill */
  ultStart(false);
  ultState.cloneAlive=true; ultState.cloneUsed=true; ultState.cloneLeft=60; ultRender();
  out.shield={
    mainIds:document.querySelectorAll('#ultHeroFighter > svg [id="ultShield"]').length,
    allUltShield:document.querySelectorAll('[id="ultShield"]').length,
    cloneShield:document.querySelectorAll('#ultCloneSvg [id="clone-ultShield"]').length,
    cloneRefs:document.querySelectorAll('#ultCloneSvg [fill="url(#clone-ultShield)"]').length,
    fill:document.querySelector('#ultHeroFighter > svg path[fill="url(#ultShield)"]').getAttribute('fill')
  };
  return out;
})()
