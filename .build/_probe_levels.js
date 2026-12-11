(function(){
try{
  var out=[];
  for(var i=0;i<12;i++){
    try{
      Trial.open(); Trial.start(i,0);
      var st=Trial._state();
      out.push({i:i,name:document.getElementById('trialTitle').textContent,kind:st&&st.q?st.q.kind:null,err:null});
      document.getElementById('trialBackBtn').click();
    }catch(e){
      out.push({i:i,err:e.message});
      try{ document.getElementById('trialBackBtn').click(); }catch(e2){}
    }
  }
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
