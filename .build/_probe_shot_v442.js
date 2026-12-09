(async function(){
  MathBrainDebug.secretStart(1);
  await new Promise(r=>setTimeout(r,500));
  var s=secretState;
  s.enemyHP=0; secretUpdateHP();
  V430.enemyShatter('monsterFighter',function(){ secretFinish(true); });
  await new Promise(r=>setTimeout(r,1400));
  // 进入第 2 关
  MathBrainDebug.secretStart(2);
  await new Promise(r=>setTimeout(r,700));
  return 'ok';
})()
