(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
// 传奇中途退出
(()=>{const d=D.data();d.cups=8300;d.pending=null;D.save();})();
out.cupsSet=D.data().cups;
D.beginBattle();await sleep(200);
out.legend=S.legend;
out.pendingAtStart=D.data().pending;
const before=D.data().cups;
$('rkQuit').click();await sleep(400);
out.legendTitle=$('rrTitle').textContent;
out.legendCup=$('rrCupRow').textContent;
out.legendRank=$('rrRankRow').textContent+'|'+$('rrRankRow').style.display;
out.legendAfter=D.data().cups+' ('+(D.data().cups-before)+')';
out.pendingAfter=D.data().pending;
// pending 补结算
$('rrBackBtn').click();await sleep(150);
(()=>{const d=D.data();d.cups=2900;d.pending={foe:2600,my:1000,legend:false};D.save();})();
const delta=Ranked.settleAbandoned();
out.abandon=delta;out.abandonCups=D.data().cups;out.abandonCleared=D.data().pending;
// 再次调用不应重复扣
out.again=Ranked.settleAbandoned();
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
