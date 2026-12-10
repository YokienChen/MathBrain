(async function(){
  var out=[];
  try{
    dbgJump(800,'calc','easy');
    for(var i=0;i<15;i++){
      generateProblem();
      out.push({disp:currentStage,problem:currentProblem.slice(0,30),ans:String(currentAnswer).slice(0,12)});
      // 模拟答对推进到下一关
      currentInput=String(currentAnswer);
      checkAnswer();
    }
  }catch(e){ out.push({err:String(e)}); }
  return JSON.stringify(out);
})()
