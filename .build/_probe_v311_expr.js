(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await wait(300);
  const settingsBtn=document.getElementById('settingsBtn');
  if(settingsBtn) settingsBtn.click();
  await wait(200);
  const pause=document.getElementById('setPauseNow');
  const pauseVal=document.getElementById('setPauseNowVal');
  const helpBtn=document.getElementById('helpBtn');
  const before=getComputedStyle(document.getElementById('settingsModal')).display;
  if(helpBtn) helpBtn.click();
  await wait(200);
  const modal=document.getElementById('helpModal');
  const text=document.getElementById('helpText');
  const box=document.querySelector('.help-box');
  const title=document.querySelector('.help-box h2');
  const result={
    settingsDisplay:before,
    pauseChecked:pause?pause.checked:null,
    pauseLabel:pauseVal?pauseVal.textContent:null,
    helpButton:!!helpBtn,
    helpDisplay:modal?getComputedStyle(modal).display:null,
    helpTitle:title?title.textContent:null,
    textLength:text?text.textContent.length:0,
    textStart:text?text.textContent.slice(0,12):'',
    textEnd:text?text.textContent.slice(-18):'',
    scrollable:text&&box?box.scrollHeight>box.clientHeight:false,
    horizontalOverflow:box?box.scrollWidth>box.clientWidth+1:false,
    version:window.MathBrain&&window.MathBrain.version?window.MathBrain.version:(typeof GAME_VERSION!=='undefined'?GAME_VERSION:null)
  };
  return result;
})()
