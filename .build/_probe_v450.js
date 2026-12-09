(async function(){
  var out={};
  try{
    var res=dbgSelfTest();
    out.selftest=res;
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
