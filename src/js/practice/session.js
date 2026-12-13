/* ================= 流程控制 ================= */
/* v2.2.0 一般模式进入前先弹难度选择 */
function diffSelectClose(){ const m=document.getElementById('diffModal'); if(m) m.style.display='none'; }
function diffSelectOpen(mode){
  currentMode=mode;
  pendingDiffMode=mode;
  const title=document.getElementById('diffModalTitle');
  if(title) title.textContent=(mode==='calc'?'心算':mode==='eq'?'解方程':mode==='sys'?'方程组':'比大小')+' · 选择难度';
  const cb=document.getElementById('diffFromStart');   // 每次进入都默认不勾选，避免静默继承上一局
  if(cb) cb.checked=false;
  // v2.5.0：两种方程模式不再提供简单档（小学生不易上手）
  const eqLike=(mode==='eq'||mode==='sys');
  const easyOpt=document.querySelector('#diffOptions .diff-option[data-diff="easy"]');
  if(easyOpt) easyOpt.style.display=eqLike?'none':'';
  if(eqLike && pickedDifficulty==='easy') diffPick('normal');
  const m=document.getElementById('diffModal');
  if(m) m.style.display='flex';
}
let pendingDiffMode='calc';
let pickedDifficulty='hard';
function diffPick(d){
  pickedDifficulty=d;
  document.querySelectorAll('#diffOptions .diff-option').forEach(el=>{
    el.classList.toggle('active',el.getAttribute('data-diff')===d);
  });
}
modeCalc.addEventListener('click',()=>diffSelectOpen('calc'));
modeCompare.addEventListener('click',()=>diffSelectOpen('compare'));
if(modeEq) modeEq.addEventListener('click',()=>diffSelectOpen('eq'));   // v2.3.0
if(modeSys) modeSys.addEventListener('click',()=>diffSelectOpen('sys')); // v2.4.0
function initDiffModal(){
  document.querySelectorAll('#diffOptions .diff-option').forEach(el=>{
    el.addEventListener('click',()=>diffPick(el.getAttribute('data-diff')));
  });
  const startBtn=document.getElementById('diffStartBtn');
  if(startBtn) startBtn.addEventListener('click',()=>{
    currentDifficulty=pickedDifficulty||'hard';
    const cb=document.getElementById('diffFromStart');
    fromStartRun=!!(cb&&cb.checked);
    diffSelectClose();
    enterGame(pendingDiffMode);
  });
  const cancelBtn=document.getElementById('diffCancelBtn');
  if(cancelBtn) cancelBtn.addEventListener('click',diffSelectClose);
}
window.addEventListener('DOMContentLoaded',initDiffModal);
function enterGame(mode){
  currentMode=mode;
  startScreen.style.display='none';
  gameScreen.style.display='flex';
  initGame();
}
restartBtn.addEventListener('click',()=>{
  resultScreen.style.display='none';
  gameScreen.style.display='flex';
  initGame();                              // 直接再来一局（同模式）
});
backMenuBtn.addEventListener('click',()=>{
  AudioSys.music('');                              // v2.5.0：回主菜单停音乐
  resultScreen.style.display='none';
  startScreen.style.display='flex';
  initStartDecor();
  renderCoins();
});

/* ---------- 中途退出：连点两下才退，防误触 ---------- */
let quitArmed=false, quitArmTimer=null;
function resetQuitBtn(){
  quitArmed=false;
  clearTimeout(quitArmTimer);
  quitBtn.classList.remove('armed');
  quitBtn.textContent='✕ 退出';
  quitBtn.style.display='none';   // v2.5.0：退出并入 ⏸️ 键
}
quitBtn.addEventListener('click',()=>{
  if(!gameActive) return;
  if(!quitArmed){
    quitArmed=true;
    quitBtn.classList.add('armed');
    quitBtn.textContent='再点一次退出';
    quitArmTimer=setTimeout(resetQuitBtn,1800);   // 1.8 秒内不点第二下则取消
  }else{
    resetQuitBtn();
    performQuit();
  }
});
/* ---------- v1.1.0 两段式暂停：首点变黄待生效，切下一题时才真暂停 ---------- */
let pauseArmed=false, pauseActive=false, pauseImmediate=false, pauseLifeBefore=0;
function resetPauseBtn(){
  pauseArmed=false;
  if(pauseBtn){ pauseBtn.classList.remove('armed'); pauseBtn.style.display=''; }
}
function resetPauseAll(){
  resetPauseBtn();
  pauseActive=false; pauseImmediate=false;
  if(pausePanel) pausePanel.style.display='none';
  if(problemContainer) problemContainer.style.display='';
  if(keyboard) keyboard.style.display='';
  if(quitBtn) quitBtn.style.display='none';
}
/* v2.5.0：⏸️ 连点 5 下直接退出（立即暂停开启时 / 终极挑战除外） */
let pauseTapCount=0,pauseTapTime=0;
if(pauseBtn) pauseBtn.addEventListener('click',()=>{
  if(!gameActive||pauseActive) return;
  const now=Date.now();
  if(now-pauseTapTime>1400) pauseTapCount=0;
  pauseTapTime=now; pauseTapCount++;
  if(pauseTapCount>=5 && !settings.pauseNow && currentMode!=='ult'){
    pauseTapCount=0; performQuit(); return;
  }
  if(settings.pauseNow){ applyPause(true); return; }
  if(!pauseArmed){
    pauseArmed=true;                       // 只变黄，不立即暂停
    pauseBtn.classList.add('armed');
    showCatBubble(PAUSE_NOTE,'pause-note'); // v2.2.7：蓝色提示
  }else{
    resetPauseBtn();                        // 变黄未生效时再点 = 取消
  }
});
function applyPause(force){
  if(pauseActive||(!pauseArmed&&!force)) return;
  AudioSys.sfx('click');            // v2.5.2：暂停音效
  pauseImmediate=!!force;
  pauseLifeBefore=life;
  resetPauseBtn();
  pauseActive=true;
  gameActive=false;                        // 停扣血/停计时/停判题
  clearInterval(lifeInterval); lifeInterval=null;
  Guard.onGameEnd();                       // 停心跳与离开补扣
  if(problemContainer) problemContainer.style.display='none';
  if(keyboard) keyboard.style.display='none';
  if(quitBtn) quitBtn.style.display='none';
  if(pauseBtn) pauseBtn.style.display='none';
  if(pausePanel) pausePanel.style.display='flex';
  const hint=document.querySelector('#pausePanel .pause-hint');
  if(hint) hint.textContent=settings.pauseNow
    ? '生命已停止流逝，继续后回到本题（按关卡扣血）'
    : '生命已停止流逝，继续后从下一题开始';
}
function resumeGame(){
  if(!pauseActive) return;
  AudioSys.sfx('click');            // v2.5.2：继续音效
  pauseActive=false;
  if(pausePanel) pausePanel.style.display='none';
  if(problemContainer) problemContainer.style.display='';
  if(keyboard) keyboard.style.display='';
  if(quitBtn) quitBtn.style.display='none';   // v2.5.0：退出已并入 ⏸️
  if(pauseBtn) pauseBtn.style.display='';
  // v2.5.0：立即暂停——回到同一关同一题，并按困难档扣血（0.125k%，封顶25%，保底1%）
  const keepProblem=(pauseImmediate && settings.pauseNow);
  if(keepProblem){
    const beforePct=life/MAX_LIFE*100;
    if(beforePct>=1){
      const pct=Math.min(25,0.125*currentStage);
      life=Math.max(MAX_LIFE*0.01,life-MAX_LIFE*pct/100);
      if(lifeFill) lifeFill.style.width=(life/MAX_LIFE*100)+'%';
      if(lifeValue) lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
    }
  }
  pauseImmediate=false;
  gameActive=true;
  problemText.style.color='#ffeb3b';
  if(!keepProblem) generateProblem();   // 两段式：显示刚拦下的下一题
  else updateInputDisplay();            // 立即暂停：原题原样继续
  answerLocked=false;
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);
  startTime=Date.now();updateTimer();
}
if(resumeBtn) resumeBtn.addEventListener('click',resumeGame);
const pauseQuitBtn=document.getElementById('pauseQuitBtn');
if(pauseQuitBtn) pauseQuitBtn.addEventListener('click',performQuit); // v2.2.7：暂停中也能退出

function performQuit(){
  gameActive=false;
  AudioSys.music('');                              // v2.5.0：退出停音乐
  clearInterval(lifeInterval);
  resetPauseAll();
  // 中途退出：仅当到达关卡 ≥ 该模式近10局最高的 85% 才记入，否则作废
  const hist=loadHistory(currentMode,currentDifficulty);
  const best=hist.length?Math.max.apply(null,hist):0;
  const reached=currentStage;
  if(best===0 || reached>=best*0.85){
    hist.push(reached);
    while(hist.length>HISTORY_SIZE) hist.shift();
    saveHistory(currentMode,hist,currentDifficulty);
  }
  // v3.1.4：中途退出若已刷新个人最高分，同样落盘（本局无结算页）
  const quitScore=Math.round(score);
  if(quitScore>bestScoreOf(currentMode,currentDifficulty)) saveBestScore(currentMode,currentDifficulty,quitScore);
  // v7.0 中途退出同样结算金币（按同一公式）；v2.2.0 乘难度倍率
  const earned=calcCoinsEarned(reached,startStage,currentDifficulty);
  addCoins(earned);
  quitBtn.style.display='none';
  if(pauseBtn) pauseBtn.style.display='none';
  gameScreen.style.display='none';
  startScreen.style.display='flex';
  initStartDecor();
  renderCoins();
}

function initGame(){
  bestScoreBeforeRun=bestScoreOf(currentMode,currentDifficulty);
  recordBroken=false;
  startStage=computeStartStage(currentMode,currentDifficulty,fromStartRun);
  currentStage=startStage;
  // 被跳过的关卡全按满分算（0错、0秒）：分数与连击都延续
  score=skippedScore(startStage);
  streak=startStage-1;
  wrongStreak=0;             // v8.7：每局重置连续错误数
  life=MAX_LIFE;currentInput="";answerLocked=false;gameActive=true;
  noSpecialCount=0;
  noDoubleExpCount=0;
  resetQuitBtn();
  resetPauseAll();
  updateUI();generateProblem();initKeyboard();
  showCatBubble('欢迎回来，先热身一下吧，已为你定制合适的难度');   // v2.1.0：每局第一题猫咪迎新
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);   // 每 0.25 秒扣 1/3；v1.1.0 分屏时×4
  AudioSys.music(currentMode);                    // v2.5.0：各模式不同背景音乐
  startTime=Date.now();updateTimer();
  startTime=Date.now();updateTimer();
  V430.startRun();
}
function decreaseLife(mult){
  if(!gameActive) return;
  mult=mult||1;                                   // 默认1，兼容历史直调
  life=Math.max(0,life-(1/3)*mult);
  lifeFill.style.width=(life/MAX_LIFE*100)+'%';
  lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
  if(life<=0) endGame();
}
function updateTimer(){
  if(!gameActive) return;
  timerText.textContent='用时: '+((Date.now()-startTime)/1000).toFixed(1)+'秒';
  setTimeout(updateTimer,100);
}

