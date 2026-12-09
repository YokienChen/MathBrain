(async function(){
  MathBrainDebug.jump(50,'calc','normal',true);
  V430.startRun();
  await new Promise(r=>setTimeout(r,300));
  V430.onCorrect({gain:3200});
  V430.comboPlus();
  await new Promise(r=>setTimeout(r,180));
  return 'ok';
})()
