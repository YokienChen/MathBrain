(function(){
try{
  dbgSelfTest();
  var txt=document.getElementById('dbgLog').textContent;
  var all=txt.split('\n');
  var v464=all.filter(function(l){return l.indexOf('4.6.4')>=0;});
  var fails=all.filter(function(l){return l.indexOf('✗')>=0||l.indexOf('FAIL')>=0||l.indexOf('失败')>=0;});
  return JSON.stringify({total:all.length,v464:v464,fails:fails.slice(0,10)});
}catch(e){return JSON.stringify({err:e.message});}
})()
