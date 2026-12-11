(function(){
try{
  function driveCheck(kindWanted,d){
    for(var i=0;i<12;i++){
      Trial.open(); Trial.start(i,d);
      var st=Trial._state();
      if(st&&st.q&&st.q.kind===kindWanted){
        var q=st.q, kb=document.getElementById('trialKb');
        if(kindWanted==='eq'){
          var roots=[];
          for(var k in q.mult){ var m=q.mult[k]; for(var j=0;j<m;j++) roots.push(parseInt(k,10)); }
          var n=st.answers.length;
          for(var a=0;a<n;a++){
            document.getElementById('t6In'+a).click();
            var v=(roots[a]!==undefined)?String(roots[a]):'';
            if(v===''){ var na=kb.querySelector('[data-k="N/A"]'); if(na) na.click(); }
            else{ if(v.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v=v.slice(1); }
              for(var c=0;c<v.length;c++) kb.querySelector('[data-k="'+v[c]+'"]').click(); }
          }
        }else{
          var ps=q.pairs;
          for(var a2=0;a2<4;a2++){
            document.getElementById('t6In'+a2).click();
            var v2=String(ps[Math.floor(a2/2)][a2%2]);
            if(v2.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v2=v2.slice(1); }
            for(var c2=0;c2<v2.length;c2++) kb.querySelector('[data-k="'+v2[c2]+'"]').click();
          }
        }
        var before=st.score;
        kb.querySelector('.key-submit').click();
        var after=Trial._state().score;
        document.getElementById('trialBackBtn').click();
        return {found:true,level:i,qhtml:q.html.replace(/<[^>]+>/g,' '),scoreOK:after>before};
      }
      document.getElementById('trialBackBtn').click();
    }
    return {found:false};
  }
  var res={};
  res.eq2=driveCheck('eq',0);
  res.eq3=driveCheck('eq',2);
  res.sys22=driveCheck('sys22',0);
  res.sys22neg=driveCheck('sys22',3);
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify(res);
}catch(e){return JSON.stringify({err:e.message});}
})()
