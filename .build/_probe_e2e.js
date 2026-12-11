(function(){
try{
  /* 找 total=15 的关卡 */
  var target=null;
  for(var i=0;i<12&&!target;i++){
    for(var d=0;d<4&&!target;d++){
      Trial.open();
      Trial.start(i,d);
      var st=Trial._state();
      if(st.total===15){ target={i:i,d:d}; break; }
      document.getElementById('trialHomeBtn').click();
    }
  }
  if(!target) return JSON.stringify({err:'no level with total=15',found:true});
  Trial.open(); Trial.start(target.i,target.d);
  var clicks=0;
  for(var k=0;k<20;k++){
    var st2=Trial._state();
    if(!st2||st2.torch<=0) break;
    st2.answers[0]=st2.q.ans;
    var sub=document.querySelector('#trialKb .key-submit');
    sub.click(); clicks++;
  }
  var fin=Trial._state();
  return JSON.stringify({level:target,clicks:clicks,score:fin?fin.score:null,total:fin?fin.total:null,expected:fin&&fin.total===15?1010000:'-'});
}catch(e){return JSON.stringify({err:e.message});}
})()
