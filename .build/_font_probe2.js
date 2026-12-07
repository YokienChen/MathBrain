(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
const d=D.data();d.cups=2900;D.save();D.beginBattle();await sleep(120);
for(let i=0;i<200&&S.q.kind!=='sys';i++)D.ask();
const el=$('problemText');
const sp=el.firstElementChild;
out.parent={cls:el.className,ff:getComputedStyle(el).fontFamily,fs:getComputedStyle(el).fontSize,inline:el.getAttribute('style')};
out.child={cls:sp.className,ff:getComputedStyle(sp).fontFamily,fs:getComputedStyle(sp).fontSize,parent:sp.parentElement.id};
// 手工造一个对照
const t=document.createElement('div');t.className='problem';t.innerHTML='<span class="sys-line">1x + 2y = 3</span>';
document.body.appendChild(t);
out.probeSys={ff:getComputedStyle(t.querySelector('span')).fontFamily};
const t2=document.createElement('div');t2.className='problem';t2.innerHTML='<span class="rk-sysline">1x + 2y = 3</span>';
document.body.appendChild(t2);
out.probeRk={ff:getComputedStyle(t2.querySelector('span')).fontFamily};
t.remove();t2.remove();
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
