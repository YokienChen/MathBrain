(function(){
  var o={};
  dbgJump(800,'calc','easy');
  o.fromStartRun=fromStartRun;
  o.startStage=startStage;
  o.cfgWarm=difficultyCfg().warmup;
  o.T=startStage+difficultyCfg().warmup-1;
  o.w800=warmupStage(800);
  o.w801=warmupStage(801);
  o.firstProblem=currentProblem;
  o.firstAns=String(currentAnswer);
  // 连打几题看曲线
  var seq=[];
  for(var i=0;i<6;i++){
    generateProblem();
    seq.push({disp:currentStage,p:currentProblem.slice(0,20)});
    currentInput=String(currentAnswer);
    answerLocked=false;
    checkAnswer();
  }
  o.seq=seq;
  return JSON.stringify(o);
})()
