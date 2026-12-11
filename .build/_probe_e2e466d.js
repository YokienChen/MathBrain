(function(){
try{
  var trace=[];
  function driveCheck(d){
    for(var i=0;i<12;i++){
      Trial.open(); Trial.start(i,d);
      var st=Trial._state();
      if(!st||!st.q||st.q.kind!=='sys22'){ document.getElementById('trialHomeBtn').click(); continue; }
      var q=st.q, kb=document.getElementById('trialKb');
      var ps=q.pairs;
      for(var a2=0;a2<4;a2++){
        document.getElementById('t6In'+a2).click();
        var v2=String(ps[a2<2?0:1][a2%2]);
        if(v2.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v2=v2.slice(1); }
        for(var c2=0;c2<v2.length;c2++) kb.querySelector('[data-k="'+v2[c2]+'"]').click();
      }
      var before=st.score;
      kb.querySelector('.key-submit').click();
      var after=Trial._state().score;
      var html=q.html.replace(/<[^>]+>/g,' ');
      document.getElementById('trialHomeBtn').click();
      return {level:i,d:d,scoreOK:after>before,html:html,pairs:JSON.stringify(ps)};
    }
    return {found:false};
  }
  var res={d0:driveCheck(0),d3a:driveCheck(3)};
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify(res);
}catch(e){return JSON.stringify({err:e.message,trace:trace});}
})()
