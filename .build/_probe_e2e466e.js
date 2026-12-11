(function(){
try{
  var trace=[];
  Trial.open(); Trial.start(11,0);
  var st=Trial._state();
  trace.push('kind:'+(st&&st.q?st.q.kind:'null'));
  var q=st.q, kb=document.getElementById('trialKb');
  trace.push('pairs:'+JSON.stringify(q.pairs));
  var ps=q.pairs;
  for(var a2=0;a2<4;a2++){
    var inp=document.getElementById('t6In'+a2);
    trace.push('inp'+a2+':'+(inp?'ok':'MISSING'));
    inp.click();
    var v2=String(ps[a2<2?0:1][a2%2]);
    trace.push('v'+a2+'='+v2);
    if(v2.charAt(0)==='-'){ var neg=kb.querySelector('[data-k="−"]'); trace.push('neg:'+(neg?'ok':'MISSING')); neg.click(); v2=v2.slice(1); }
    for(var c2=0;c2<v2.length;c2++){
      var dk=kb.querySelector('[data-k="'+v2[c2]+'"]');
      if(!dk){ trace.push('key MISSING:'+v2[c2]); throw new Error('key missing '+v2[c2]); }
      dk.click();
    }
    trace.push('done'+a2);
  }
  var before=st.score;
  kb.querySelector('.key-submit').click();
  var after=Trial._state().score;
  document.getElementById('trialHomeBtn').click();
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify({scoreOK:after>before,trace:trace});
}catch(e){return JSON.stringify({err:e.message,trace:trace});}
})()
