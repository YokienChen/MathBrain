(async function(){
  var o={};
  try{
    var res=dbgSelfTest();
    var fails=(res.detail||[]).filter(function(x){return x.indexOf('FAIL')===0;});
    o.selftest={pass:res.pass,fail:res.fail,fails:fails};
  }catch(e){ o.stErr=String(e); }
  try{
    var entry=document.getElementById('modeTrial');
    entry.click();
    o.selectVisible=document.getElementById('trialSelectScreen').style.display;
    o.gridCards=document.querySelectorAll('#trialGrid .t6-card').length;
    document.getElementById('trialBackBtn').click();
    o.backToStart=document.getElementById('startScreen').style.display;
    entry.click();
    Trial.start(3,1);
    o.gameScreenVisible=document.getElementById('trialGameScreen').style.display;
    o.q=document.getElementById('trialProblemText').textContent.slice(0,20);
    document.getElementById('trialHomeBtn').click();
    o.exitToSelect=document.getElementById('trialSelectScreen').style.display;
    document.getElementById('trialBackBtn').click();
    o.finalBack=document.getElementById('startScreen').style.display;
  }catch(e){ o.err=String(e).slice(0,120); }
  return JSON.stringify(o);
})()
