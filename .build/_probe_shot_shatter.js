(async function(){
  MathBrainDebug.secretStart(1);
  await new Promise(r=>setTimeout(r,600));
  // 直接把敌人血量打空并触发碎片
  var s=secretState;
  if(s){ s.enemyHP=0; secretUpdateHP(); V430.secretMilestone(0,s.enemyMax); V430.enemyShatter('monsterFighter',function(){}); }
  await new Promise(r=>setTimeout(r,260));
  return 'ok';
})()
