(function(){
try{
  var out=[];
  for(var d=0;d<4;d++){
    for(var i=0;i<12;i++){
      var entry={d:d,i:i};
      try{
        Trial.open(); Trial.start(i,d);
        var st=Trial._state();
        entry.kind=st&&st.q?st.q.kind:'null';
        if(st&&st.q&&st.q.kind==='sys22'){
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
          entry.scoreOK=Trial._state().score>before;
        }
      }catch(e){ entry.err=e.message; }
      try{ document.getElementById('trialHomeBtn').click(); }catch(e2){}
      out.push(entry);
    }
  }
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  var bad=out.filter(function(o){return o.err;});
  var fails=out.filter(function(o){return o.kind==='sys22'&&o.scoreOK===false;});
  return JSON.stringify({bad:bad.slice(0,5),sys22fails:fails.slice(0,5),sys22total:out.filter(function(o){return o.kind==='sys22';}).length});
}catch(e){return JSON.stringify({err:e.message});}
})()
