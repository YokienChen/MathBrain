(function(){
  var out={};
  try{
    out.version=(typeof GAME_VERSION!=='undefined')?GAME_VERSION:'undefined';
    out.cat=!!document.getElementById('catBuddy');
    out.bg=!!document.getElementById('v430Bg');
    out.title=document.title;
    out.err=(typeof lastError!=='undefined')?lastError:'none';
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
