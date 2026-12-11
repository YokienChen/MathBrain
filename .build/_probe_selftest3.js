(function(){
try{
  var txt=document.getElementById('dbgLog').textContent;
  var all=txt.split('\n');
  var v46=all.filter(function(l){return l.indexOf('4.6')>=0;});
  return JSON.stringify({total:all.length,v46:v46.slice(0,40)});
}catch(e){return JSON.stringify({err:e.message});}
})()
