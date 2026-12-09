(function(){
  var out={};
  try{
    // 音效音高关系：playbackRate 越大音越高
    out.rate_star=AudioSys.sfxRate(0);
    out.rate_catVoice=AudioSys.sfxRate(4);
    out.rate_milestone=AudioSys.sfxRate(4);
    out.milestoneMatchesCat=AudioSys.sfxRate(4)===AudioSys.sfxRate(4);
    out.milestoneHigherThanOldStar=AudioSys.sfxRate(4)>AudioSys.sfxRate(0);
    var src=document.documentElement.innerHTML;
    out.milestoneBranch=src.indexOf("name==='milestone'")>=0;
    out.throttle6=src.indexOf("if(i%6===0) AudioSys.sfx('milestone');")>=0;
    out.starStillElsewhere=(src.split("AudioSys.sfx('star')").length-1);
    // 卡片：一般模式不含段位
    V430.setLevel(2); V430.startRun();
    V430.onCorrect({gain:1200});
    V430.makeCard();
    out.cardModal=document.getElementById('v430CardModal').className;
    out.ok=true;
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
