(async function(){
  var res=dbgSelfTest();
  var fails=(res.detail||[]).filter(function(x){return x.indexOf('FAIL')===0;});
  return JSON.stringify({pass:res.pass,fail:res.fail,fails:fails});
})()
