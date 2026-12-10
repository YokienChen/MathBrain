(function(){
  var o={};
  try{
    var res=dbgSelfTest();
    var fails=(res.detail||[]).filter(function(x){return x.indexOf('FAIL')===0;});
    o.selftest={pass:res.pass,fail:res.fail,fails:fails};
  }catch(e){ o.stErr=String(e); }
  try{
    /* 简单 800 进入：前 12 题难度曲线 */
    dbgJump(800,'calc','easy');
    var seq=[];
    for(var i=0;i<12;i++){
      generateProblem();
      seq.push(currentProblem.slice(0,18));
      currentInput=String(currentAnswer);
      answerLocked=false;
      checkAnswer();
    }
    o.curve=seq;
    /* 金币新规则 */
    o.coins={a:calcCoinsEarned(210,200,'easy'),b:calcCoinsEarned(100,70,'normal'),c:calcCoinsEarned(200,1,'easy')};
  }catch(e){ o.err=String(e); }
  return JSON.stringify(o);
})()
