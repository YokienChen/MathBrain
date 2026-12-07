(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
// 1) 速胜奖杯公式
out.ko=[D.koTrophy(20),D.koTrophy(0),D.koTrophy(55),D.koTrophy(12.5)];
// 2) 打一半点退出 → 判负扣杯
const d=D.data();d.cups=2900;d.pending=null;D.save();
D.beginBattle();await sleep(200);
S.myScore=2000;S.foe.score=1800;S.elapsed=40;
out.before=D.data().cups;
out.quitVisible=(()=>{const r=$('rkQuit').getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];})();
$('rkQuit').click();
await sleep(400);
out.active=S.active;
out.title=$('rrTitle').textContent;
out.cupRow=$('rrCupRow').textContent;
out.resultShown=$('rankedResultScreen').style.display;
out.cupsAfter=D.data().cups;
out.pendingCleared=D.data().pending;
out.myRow=$('rrMyRow').textContent;out.foeRow=$('rrFoeRow').textContent;
// 3) 传奇中途退出
$('rrBackBtn').click();await sleep(150);
d.cups=8300;D.save();D.beginBattle();await sleep(200);
$('rkQuit').click();await sleep(400);
out.legendTitle=$('rrTitle').textContent;
out.legendCup=$('rrCupRow').textContent;
out.legendRank=$('rrRankRow').textContent;
out.legendShown=$('rrRankRow').style.display;
// 4) pending 补结算（模拟被杀）
$('rrBackBtn').click();await sleep(150);
d.cups=2900;d.pending={foe:2600,my:1000,legend:false};D.save();
const delta=Ranked.settleAbandoned();
out.abandon=delta;out.abandonCups=D.data().cups;out.abandonCleared=D.data().pending;
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
