(function(){
  try{
    var r = dbgSelfTest();
    return JSON.stringify({pass:r.pass, fail:r.fail, fails:r.detail.filter(function(x){return x.indexOf('FAIL')===0;})});
  }catch(e){ return JSON.stringify({error:String(e), stack:e&&e.stack}); }
})()
