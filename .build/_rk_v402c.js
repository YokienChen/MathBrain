(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
// 纯函数抽查
out.fn=[0,10,20,60,120,179.9,180].map(e=>e+'→'+D.koTrophy(e)).join(' ');
// 各时长 KO 胜
const cases=[10,20,180];
out.cases=[];
for(const t of cases){
  (()=>{const d=D.data();d.cups=2900;d.pending=null;D.save();})();
  D.beginBattle();await sleep(120);
  S.myScore=5200;S.foe.score=1500;S.elapsed=t;
  D.finish('ko-win');
  await sleep(260);
  out.cases.push(t+'s:'+$('rrCupRow').textContent+'/'+$('rrTitle').textContent);
  $('rrBackBtn').click();await sleep(120);
}
// 被 KO 输：20 秒
(()=>{const d=D.data();d.cups=2900;d.pending=null;D.save();})();
D.beginBattle();await sleep(120);
S.myScore=500;S.foe.score=4200;S.elapsed=20;
D.finish('ko-lose');await sleep(260);
out.lose20=$('rrCupRow').textContent;
// 时间到拼分胜仍 42 上限
$('rrBackBtn').click();await sleep(120);
(()=>{const d=D.data();d.cups=2900;d.pending=null;D.save();})();
D.beginBattle();await sleep(120);
S.myScore=6000;S.foe.score=1200;D.finish('score-win');await sleep(260);
out.scoreWin=$('rrCupRow').textContent;
// 中途退出仍正常
$('rrBackBtn').click();await sleep(120);
(()=>{const d=D.data();d.cups=2900;d.pending=null;D.save();})();
D.beginBattle();await sleep(150);S.myScore=900;S.foe.score=3000;S.elapsed=30;
$('rkQuit').click();await sleep(300);
out.quit=$('rrTitle').textContent+' '+$('rrCupRow').textContent;
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
