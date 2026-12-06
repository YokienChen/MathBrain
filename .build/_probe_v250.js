window.addEventListener("DOMContentLoaded",function(){setTimeout(async function(){
var out=[],errs=[];
window.onerror=function(m){errs.push(String(m));};
function gen(mode,diff,stage){
  currentMode=mode;currentDifficulty=diff;fromStartRun=true;gameActive=true;answerLocked=false;
  currentStage=stage;try{generateProblem();}catch(e){errs.push(mode+'/'+diff+'/'+stage+':'+e.message);}
  return currentProblem;
}
try{
  startScreen.style.display='none';gameScreen.style.display='flex';
  // 1. eq 41-50 kx²=m 缓冲
  var buf=[];
  for(var s=41;s<=50;s++){ var p=gen('eq','hard',s); buf.push(sysLines===undefined?'':(eqQuadBuf?eqQuadBuf.k+'x²='+eqQuadBuf.m+'|'+eqRoots.join(','):'NONE')); }
  out.push('BUF='+buf.join(';'));
  out.push('BUFBOX='+eqInputs.length+'/'+document.querySelectorAll('#eqBoxes .eq-box').length);
  // 2. 51-55 系数 ±6
  var mx=0,lead=0,nosol=0;
  for(var i=0;i<160;i++){
    gen('eq','hard',51+(i%5));
    if(eqCoeffs) eqCoeffs.forEach(function(v){var n=Math.abs(Number(v));if(n>mx)mx=n;});
    if(eqCoeffs) lead=Math.max(lead,Math.abs(Number(eqCoeffs[eqCoeffs.length-1])));
  }
  out.push('Q51_55 max='+mx+' lead='+lead);
  // 5. 无解最高次系数为1（抽样 81-100）
  for(var i=0;i<300;i++){
    gen('eq','hard',81+(i%20));
    if(eqRoots.length===0&&eqCoeffs){ nosol++; if(eqCoeffs[eqCoeffs.length-1]!==1n) out.push('NOSOL_BAD='+currentProblem); }
  }
  out.push('NOSOL='+nosol);
  // 3. 普通档压缩映射
  currentDifficulty='normal';
  out.push('MAP='+[1,30,60,61,63,90,150].map(function(d){return d+':'+eqSysContentFromDisplay(d);}).join(','));
  // 4. 禁止连续同题
  currentDifficulty='hard';
  var dup=0,prev=null;
  for(var i=0;i<250;i++){ var p=gen('calc','hard',100); if(p===prev)dup++; prev=p; }
  out.push('DUP='+dup);
  // 9/12 设置与缩放
  out.push('SETTINGS='+JSON.stringify({pauseNow:settings.pauseNow,font:settings.font,model:settings.model,btn:!!document.getElementById('settingsBtn'),modal:!!document.getElementById('settingsModal')}));
  // 10 立即暂停
  settings.pauseNow=true;
  currentMode='calc';currentDifficulty='hard';gen('calc','hard',100);
  var before=currentProblem,life0=life=180;
  applyPause(true);
  out.push('PAUSE='+pauseActive+','+pauseImmediate);
  resumeBtn.click();
  out.push('RESUME='+(currentProblem===before)+'|life='+life.toFixed(2)+'|active='+gameActive);
  settings.pauseNow=false;
  // 15 题干位置
  var mid=document.querySelector('.ult-mid'),low=document.querySelector('.ult-lower');
  out.push('ULT_LAYOUT='+(mid?mid.textContent.indexOf('—'):-1)+'|'+(low?low.textContent.trim().slice(0,20):'none'));
  var sm=document.querySelector('.combat-mid'),sl=document.querySelector('.secret-lower');
  out.push('SEC_LAYOUT='+(sm?sm.textContent.replace(/\s/g,'').slice(0,40):'none')+'|'+(sl?sl.textContent.trim().slice(0,20):'none'));
  // 8 螃蟹台词
  ultCrabTalk();
  out.push('CRAB='+document.getElementById('crabBubble').textContent);
  // 6 特效元素
  out.push('FX='+(!!document.getElementById('ultHeroFighter'))+','+(!!document.getElementById('ultCrabFighter')));
}catch(e){ out.push('ERR='+e.message+'|'+(e.stack||'').slice(0,300)); }
var d=document.createElement("div");d.id="p250";d.textContent=out.join(' | ')+' | ERRS='+errs.slice(0,6).join(';');document.body.appendChild(d);
},0);});
