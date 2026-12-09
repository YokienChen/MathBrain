(async function(){
  var out={};
  try{
    // 1. 敌人死亡 → 碎片 → 1 秒后结算
    MathBrainDebug.secretStart(1);
    await new Promise(r=>setTimeout(r,600));
    var t0=Date.now();
    var s=secretState;
    s.enemyHP=0; secretUpdateHP();
    V430.enemyShatter('monsterFighter',function(){ out.settleDelay=Date.now()-t0; });
    out.activeRightAfter=s.active;
    await new Promise(r=>setTimeout(r,600));
    out.activeAt600=s.active;
    out.resultVisibleAt600=(document.getElementById('secretResult')||{}).style?document.getElementById('secretResult').style.display:'n/a';
    await new Promise(r=>setTimeout(r,700));
    out.activeAt1300=s.active;
    out.resultVisibleAt1300=(document.getElementById('secretResult')||{}).style?document.getElementById('secretResult').style.display:'n/a';

    // 2. 终极挑战 50 关里程碑
    var bEl=document.getElementById('v430BannerMain');
    V430.ultMilestone(50); out.ult50=bEl.textContent;
    out.ultSub=document.getElementById('v430BannerSub').textContent;
    V430.ultMilestone(51); out.ult51=bEl.textContent;
    out.ok=true;
  }catch(e){ out.error=String(e); out.stack=e&&e.stack; }
  return JSON.stringify(out);
})()
