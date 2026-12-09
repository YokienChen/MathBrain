(async function(){
  MathBrainDebug.jump(30,'calc','normal',true);
  await new Promise(r=>setTimeout(r,500));
  var cat=document.getElementById('catBuddy');
  cat.click();
  await new Promise(r=>setTimeout(r,150));
  return 'ok';
})()
