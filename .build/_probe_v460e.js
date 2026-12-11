(async function(){
  var o={};
  try{
    Trial.start(0,0);
    var coinsBefore=loadV7().coins||0;
    var firstDone=Trial.doneOf(0,0);
    var okBtn=document.querySelector('#trialKb .t6-key-ok');
    for(var i=0;i<10;i++){
      var st=Trial._state();
      var ans=String(st.q.ans);
      var btns=document.querySelectorAll('#trialKb .t6-key');
      function pressKeySim(k){
        for(var j=0;j<btns.length;j++){ if(btns[j].dataset.k===k){ btns[j].click(); return; } }
      }
      for(var c=0;c<ans.length;c++) pressKeySim(ans[c]);
      okBtn.click();
      if(st.torch===0) break;
    }
    await new Promise(function(r){ setTimeout(r,1800); });
    o.score=Trial._state().score;
    o.panelVisible=document.getElementById('trialResultPanel').style.display;
    o.flameOut=document.getElementById('t6Flame').getAttribute('class').indexOf('t6-out')>=0;
    o.resGold=document.getElementById('t6ResGold').textContent;
    o.resScore=document.getElementById('t6ResScore').textContent;
    o.coinsDelta=(loadV7().coins||0)-coinsBefore;
    o.best=Trial.bestOf(0,0);
    o.doneMark=Trial.doneOf(0,0);
    o.firstWasDone=firstDone;
    o.fxClass=document.getElementById('trialFx').className;
    o.gridBestAfter=(function(){ Trial.open(); return Trial.bestOf(0,0); })();
  }catch(e){ o.err=String(e).slice(0,150); }
  return JSON.stringify(o);
})()
