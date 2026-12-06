window.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){
    var what=location.hash.replace('#','');
    if(what==='set'){ document.getElementById('settingsBtn').click(); }
    if(what==='sec'){ dbgSecretStart(10); }
    if(what==='ult'){ dbgUltStart(true); }
    if(what==='pause'){
      settings.pauseNow=true;
      dbgJump(120,'calc','hard',true);
      document.getElementById('pauseBtn').click();
    }
  },150);
});
