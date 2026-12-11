(function(){
try{
  dbgSelfTest();
  var txt=document.getElementById('dbgLog').textContent;
  var all=txt.split('\n');
  var idx=-1;
  for(var i=0;i<all.length;i++){ if(all[i].indexOf('v4.6.1 入口点击')>=0) idx=i; }
  return JSON.stringify({ctx:all.slice(Math.max(0,idx-4),idx+3),idx:idx});
}catch(e){return JSON.stringify({err:e.message});}
})()
