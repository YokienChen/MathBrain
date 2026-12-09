(async function(){
  V430.setLevel(2);
  V430.startRun();
  V430.onCorrect({gain:1200}); V430.onCorrect({gain:900}); V430.onCorrect({gain:1500});
  await new Promise(r=>setTimeout(r,200));
  V430.makeCard();
  await new Promise(r=>setTimeout(r,300));
  return 'ok';
})()
