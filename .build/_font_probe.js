(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
// 一般模式方程组
currentMode='sys';currentDifficulty='hard';startScreen.style.display='none';gameScreen.style.display='flex';
gameScreen.className='screen game-screen';
initGame();
for(let i=0;i<80&&currentMode==='sys'&&(!sysLines||!sysLines.length);i++){}
const normalEl=$('problemText');
out.normal={cls:normalEl.className,ff:getComputedStyle(normalEl).fontFamily,fs:getComputedStyle(normalEl).fontSize,
  lineCls:normalEl.querySelector('span')?normalEl.querySelector('span').className:'-',
  lineFf:normalEl.querySelector('span')?getComputedStyle(normalEl.querySelector('span')).fontFamily:'-'};
gameActive=false;if(lifeInterval)clearInterval(lifeInterval);
// 排位战方程组
const d=D.data();d.cups=2900;D.save();D.beginBattle();await sleep(120);
for(let i=0;i<200&&S.q.kind!=='sys';i++)D.ask();
const rkEl=$('problemText');
out.ranked={cls:rkEl.className,ff:getComputedStyle(rkEl).fontFamily,fs:getComputedStyle(rkEl).fontSize,
  lineCls:rkEl.querySelector('span')?rkEl.querySelector('span').className:'-',
  lineFf:rkEl.querySelector('span')?getComputedStyle(rkEl.querySelector('span')).fontFamily:'-',html:rkEl.innerHTML.slice(0,120)};
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
