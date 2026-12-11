(function(){
try{
  dbgSelfTest();
  var txt=document.getElementById('dbgLog').textContent;
  var all=txt.split('\n');
  var v466=all.filter(function(l){return l.indexOf('4.6.6')>=0;});
  var fails=all.filter(function(l){return l.indexOf('FAIL')>=0;});
  return JSON.stringify({total:all.length,v466:v466,fails:fails.slice(0,8)});
}catch(e){return JSON.stringify({err:e.message});}
})()
