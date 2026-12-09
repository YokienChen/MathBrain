(async function(){
  var out={};
  try{
    var el=document.getElementById('monsterFighter');
    // 1. 第1关：打死炎魔 → 炸碎
    MathBrainDebug.secretStart(1);
    await new Promise(r=>setTimeout(r,600));
    out.level1_opacityBefore=el.style.opacity||'(空)';
    out.level1_visibleBefore=getComputedStyle(el).opacity;

    var s=secretState;
    s.enemyHP=0; secretUpdateHP();
    V430.enemyShatter('monsterFighter',function(){ secretFinish(true); });
    await new Promise(r=>setTimeout(r,400));
    out.afterShatter_opacity=el.style.opacity;
    out.afterShatter_visible=getComputedStyle(el).opacity;
    out.afterShatter_transform=el.style.transform;
    await new Promise(r=>setTimeout(r,900));

    // 2. 进第2关：炎魔应恢复可见
    MathBrainDebug.secretStart(2);
    await new Promise(r=>setTimeout(r,700));
    out.level2_opacity=el.style.opacity||'(空)';
    out.level2_transform=el.style.transform||'(空)';
    out.level2_visible=getComputedStyle(el).opacity;
    out.level2_display=getComputedStyle(el).display;
    out.level2_rect=(function(){var r=el.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)};})();
    out.level2_enemyHP=secretState.enemyHP;

    // 3. 文案与打死不弹里程碑
    var b=document.getElementById('v430BannerMain');
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(750,1000);
    out.banner25=b.textContent;
    out.sub25=document.getElementById('v430BannerSub').textContent;
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(0,1000);
    out.bannerOnKill=b.textContent||'(空=未触发)';
    // 跨档：一击打死
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(250,1000);
    out.banner75=b.textContent;
    out.ok=true;
  }catch(e){ out.error=String(e); out.stack=e&&e.stack; }
  return JSON.stringify(out);
})()
