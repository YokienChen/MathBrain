(function(){
try{
  var trace=[];
  function driveCheck(kindWanted,d){
    for(var i=0;i<12;i++){
      trace.push('L'+i);
      Trial.open();
      trace.push('opened');
      Trial.start(i,d);
      trace.push('started');
      var st=Trial._state();
      if(!st||!st.q){ continue; }
      if(st.q.kind!==kindWanted){ trace.push('skip'); document.getElementById('trialHomeBtn').click(); continue; }
      trace.push('match');
      var q=st.q, kb=document.getElementById('trialKb');
      var roots=[];
      for(var k in q.mult){ var m=q.mult[k]; for(var j=0;j<m;j++) roots.push(parseInt(k,10)); }
      trace.push('roots:'+JSON.stringify(roots));
      var n=st.answers.length;
      trace.push('n:'+n);
      for(var a=0;a<n;a++){
        document.getElementById('t6In'+a).click();
        var v=(roots[a]!==undefined)?String(roots[a]):'';
        trace.push('fill'+a+':'+v);
        if(v===''){ var na=kb.querySelector('[data-k="N/A"]'); if(na) na.click(); }
        else{ if(v.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v=v.slice(1); }
          for(var c=0;c<v.length;c++) kb.querySelector('[data-k="'+v[c]+'"]').click(); }
        trace.push('filled'+a);
      }
      var before=st.score;
      kb.querySelector('.key-submit').click();
      trace.push('submitted');
      var after=Trial._state().score;
      document.getElementById('trialHomeBtn').click();
      trace.push('back');
      return {level:i,scoreOK:after>before,html:q.html};
    }
    return {found:false};
  }
  var r=driveCheck('eq',0);
  return JSON.stringify({r:r,trace:trace});
}catch(e){return JSON.stringify({err:e.message,trace:trace});}
})()
