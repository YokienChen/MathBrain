(function(){
  var out={};
  try{
    V430.setLevel(2);
    // 1. 一般模式连击从0 + 无挡题特效
    V430.startRun();
    var el=document.getElementById('v430Combo');
    out.comboStart = el ? el.textContent : 'no-el';
    var L=document.getElementById('v430FxLayer'); if(L) L.innerHTML='';
    V430.onCorrect({gain:3000});
    out.comboAfter1 = V430.stats().run.combo;
    V430.onCorrect({gain:100});
    out.comboAfter2 = V430.stats().run.combo;
    out.generalFloats = document.querySelectorAll('.v430-float').length;
    out.generalBursts = document.querySelectorAll('.v430-burst').length;
    out.generalBanner = document.getElementById('v430Banner').className;
    V430.onWrong();
    out.comboAfterWrong = V430.stats().run.combo;
    out.comboDisplayAfterWrong = el ? el.textContent : 'no-el';
    // 2. 排位实时连击（模拟结构）
    V430.startRanked();
    V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100});
    var gs=document.getElementById('gameScreen'); var keep=gs.className;
    if(gs.className.indexOf('ranked')<0) gs.className+=' ranked';
    V430.updateRankedStrip({myScore:500});
    out.rankComboDisplay = el ? el.textContent : 'no-el';
    out.rankStatsMax = V430.stats().ranked.maxCombo;
    out.rankFloats = document.querySelectorAll('.v430-float').length;
    out.rankBursts = document.querySelectorAll('.v430-burst').length;
    gs.className=keep;
    out.ok=true;
  }catch(e){ out.error=String(e); out.stack=e&&e.stack; }
  return JSON.stringify(out);
})()
