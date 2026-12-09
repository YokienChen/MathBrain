(async function(){
  var out={};
  try{
    var s=secretState;
    MathBrainDebug.secretStart(1);
    await new Promise(r=>setTimeout(r,500));
    s=secretState;
    out.enemyMax=s.enemyMax;
    out.startHP=s.enemyHP;
    // 记录结算时刻
    var t0=Date.now();
    var origFinish=window.secretFinish;
    out.shattered=false;
    // 直接把血打空，触发真实死亡路径（enemyHP<=0 分支）
    s.enemyHP=0;
    secretUpdateHP();
    // 模拟投弹命中回调里的死亡分支
    V430.enemyShatter('monsterFighter',function(){ out.settleDelay=Date.now()-t0; out.shattered=true; secretFinish(true); });
    await new Promise(r=>setTimeout(r,1300));
    out.activeAfter=s.active;
    out.resultScreenShown=(function(){ var e=document.getElementById('secretResult'); return e?getComputedStyle(e).display:'n/a'; })();
    out.ok=true;
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
