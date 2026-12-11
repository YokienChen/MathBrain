(function(){
try{
  dbgSelfTest();
  var log=document.getElementById('dbgLog');
  var txt=log?log.textContent:'(no dbgLog)';
  var fails=(txt.match(/✗|FAIL|失败/g)||[]).length;
  return JSON.stringify({fails:fails,tail:txt.slice(-600)});
}catch(e){return JSON.stringify({err:e.message});}
})()
