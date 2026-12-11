(function(){
try{
  var txt=document.getElementById('dbgLog').textContent;
  var lines=txt.split('\n').filter(function(l){return l.indexOf('v4.6.3')>=0||l.indexOf('v4.6.0 出题器④')>=0||l.indexOf('火焰题')>=0;});
  var fail=txt.split('\n').filter(function(l){return l.indexOf('✗')>=0||l.indexOf('FAIL')>=0;});
  return JSON.stringify({v463:lines,failLines:fail.slice(0,5)});
}catch(e){return JSON.stringify({err:e.message});}
})()
