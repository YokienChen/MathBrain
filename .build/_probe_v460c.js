(async function(){
  var o={};
  try{
    Trial.start(0,0);   // 第①关普通：10 题
    var coinsBefore=loadV7().coins||0;
    var firstDone=Trial.doneOf(0,0);
    for(var i=0;i<10;i++){
      var st=Trial._state();
      var ans=st.q.ans;
      st.answers[0]=ans;
      submit();
      if(st.torch===0) break;
    }
    o.score=Trial._state().score;
    o.panelVisible=document.getElementById('trialResultPanel').style.display;
    o.flameOut=document.getElementById('t6Flame').className.indexOf('t6-out')>=0;
    o.resGold=document.getElementById('t6ResGold').textContent;
    o.coinsDelta=(loadV7().coins||0)-coinsBefore;
    o.best=Trial.bestOf(0,0);
    o.doneMark=Trial.doneOf(0,0);
    o.firstWasDone=firstDone;
    o.fxClass=document.getElementById('trialFx').className;
    o.countQ=(loadV7().qa||0);
  }catch(e){ o.err=String(e).slice(0,120); }
  return JSON.stringify(o);
})()
