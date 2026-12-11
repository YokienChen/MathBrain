(function(){
try{
  dbgSelfTest();
  var txt=document.getElementById('dbgLog').textContent;
  var all=txt.split('\n');
  var v463=all.filter(function(l){return l.indexOf('4.6.3')>=0;});
  var fire=all.filter(function(l){return l.indexOf('火焰题')>=0||l.indexOf('出题器④')>=0;});
  var fails=all.filter(function(l){return l.indexOf('✗')>=0||l.indexOf('FAIL')>=0;});
  return JSON.stringify({total:all.length,v463:v463,fire:fire,fails:fails.slice(0,5)});
}catch(e){return JSON.stringify({err:e.message});}
})()
