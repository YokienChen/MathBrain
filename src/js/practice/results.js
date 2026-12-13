/* ================= 特效 ================= */
function spawnStars(rainbow){
  const count=34;
  for(let i=0;i<count;i++){
    const s=document.createElement('div');
    s.className='star-particle'+(rainbow?' rainbow':'');
    if(rainbow){                                  // v3.1.4：突破最高分用彩色星光
      const hue=Math.floor(Math.random()*360);
      s.style.color='hsl('+hue+',100%,66%)';
      s.style.textShadow='0 0 10px hsl('+hue+',100%,60%),0 0 22px hsl('+hue+',100%,52%)';
    }
    s.textContent=Math.random()<0.65?'★':'✦';
    const edge=Math.floor(Math.random()*4);
    if(edge===0){s.style.left=(Math.random()*100)+'%';s.style.top='0%';}
    else if(edge===1){s.style.left=(Math.random()*100)+'%';s.style.top='98%';}
    else if(edge===2){s.style.left='0%';s.style.top=(Math.random()*100)+'%';}
    else{s.style.left='98%';s.style.top=(Math.random()*100)+'%';}
    s.style.fontSize=(14+Math.random()*22)+'px';
    s.style.animationDelay=(Math.random()*0.35)+'s';
    starOverlay.appendChild(s);
    if(i%6===0) AudioSys.sfx('milestone');               // v4.4.1：改用柔和里程碑音，并节流避免刺耳
    setTimeout(()=>s.remove(),2600);
  }
}
function showMilestone(text){
  milestoneToast.textContent=text;
  milestoneToast.classList.add('show');
  clearTimeout(showMilestone._t);
  showMilestone._t=setTimeout(()=>milestoneToast.classList.remove('show'),1800);
}

/* ================= 结束 ================= */
let resultActionsTimer=null;
function endGame(){
  gameActive=false;
  AudioSys.music('');                      // v3.1.4：游戏结束立即停 BGM，避免回主屏后还在响
  clearInterval(lifeInterval);
  resetPauseAll();
  Guard.onGameEnd();                       // v1.1.0：清除防外挂活跃标记
  recordStage();                           // 记录本次到达关卡，供下局计算起点（按模式）
  const finalScoreVal=Math.round(score);
  finalStage.textContent=currentStage-1;
  finalScore.textContent=finalScoreVal;
  // v7.0 金币结算：达到关卡 currentStage，本局起点 startStage
  const reached=currentStage;
  const earned=calcCoinsEarned(reached,startStage,currentDifficulty);
  addCoins(earned);
  renderCoins();
  const coinEarnedEl=document.getElementById('coinEarned');
  if(coinEarnedEl) coinEarnedEl.textContent=earned;
  // v3.1.4：结算显示「难度 + 模式」，不再显示超过百分比
  const diffLabel=document.getElementById('resultDifficulty');
  if(diffLabel) diffLabel.textContent='本次难度：'+(DIFF_CFG[currentDifficulty]||DIFF_CFG.hard).name+'模式 · '+(MODE_LABEL[currentMode]||'心算')+'模式';
  // v3.1.4：个人最高分——破纪录时结算显示旧纪录，并落盘新纪录
  const prevBest=Number(bestScoreBeforeRun)||0;
  const isNewRecord=prevBest>0 && finalScoreVal>prevBest;
  if(finalScoreVal>prevBest) saveBestScore(currentMode,currentDifficulty,finalScoreVal);
  const recordRow=document.getElementById('newRecordRow');
  const oldBestEl=document.getElementById('oldBestScore');
  if(recordRow) recordRow.style.display=isNewRecord?'':'none';
  if(isNewRecord&&oldBestEl) oldBestEl.textContent=prevBest.toLocaleString('zh-CN');
  gameScreen.style.display='none';
  resultScreen.style.display='flex';
  V430.onRunEnd();
  // v2.1.0：死亡后 1 秒内不显示“再来一局 / 返回”，防极限答题时误触返回丢分
  const actions=document.getElementById('resultActions');
  if(actions){
    actions.style.visibility='hidden';
    actions.style.pointerEvents='none';
    clearTimeout(resultActionsTimer);
    resultActionsTimer=setTimeout(()=>{
      if(resultScreen.style.display==='flex'){
        actions.style.visibility='';
        actions.style.pointerEvents='';
      }
    },1000);
  }
}

/* ================= 工具 ================= */
function getRandomInt(min,max){return Math.floor(Math.random()*(max-min+1))+min;}

