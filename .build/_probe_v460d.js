(async function(){
  var o={};
  try{
    Trial.start(0,0);
    var coinsBefore=loadV7().coins||0;
    var firstDone=Trial.doneOf(0,0);
    var okBtn=document.querySelector('#trialKb .t6-key-ok');
    for(var i=0;i<10;i++){
      var st=Trial._state();
      /* 把正确答案打进输入框（模拟键盘逐键） */
      var ans=String(st.q.ans);
      for(var c=0;c<ans.length;c++){ pressKeySim(ans[c]); }
      okBtn.click();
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
    function pressKeySim(k){
      var btns=document.querySelectorAll('#trialKb .t6-key');
      for(var j=0;j<btns.length;j++){ if(btns[j].dataset.k===k){ btns[j].click(); return; } }
    }
  }catch(e){ o.err=String(e).slice(0,120); }
  return JSON.stringify(o);
})()
