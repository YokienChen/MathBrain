(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await wait(250);
  localStorage.removeItem('mathbrain_best_score_v1');
  localStorage.setItem('mathbrain_best_score_v1',JSON.stringify({calc_hard:1000}));
  enterGame('calc');
  const before=bestScoreBeforeRun;
  currentStage=10;streak=10;score=1001;currentAnswer=42n;currentInput='42';answerLocked=false;gameActive=true;
  checkAnswer();
  const effect={toast:document.getElementById('milestoneToast').textContent,rainbow:document.querySelectorAll('.star-particle.rainbow').length};
  score=2000;currentStage=20;endGame();
  const nr=document.getElementById('newRecordRow');
  const result={text:nr.textContent.trim(),shown:nr.style.display!=='none'};
  enterGame('calc');
  return {before,effect,result,afterRestartBest:bestScoreBeforeRun,recordBroken};
})()
