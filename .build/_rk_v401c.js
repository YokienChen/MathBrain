(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
dbgSelfTest();
out.selfFail=DBG_LOG.filter(l=>l.indexOf('FAIL')>=0);
out.selfPass=DBG_LOG.filter(l=>l.indexOf('PASS')>=0).length;
// 完整一局：匹配 → 答题 → 速胜 → 结算 +杯 → 返回大厅，确认 pending 不留
(()=>{const d=D.data();d.cups=2900;d.pending=null;D.save();})();
$('rankedEntry').click();await sleep(100);
$('rlFightBtn').click();await sleep(7600);
out.inBattle=S.active;
const q=S.q;
if(q.kind==='cmp'){ const b=[...document.querySelectorAll('#keyboard .key')].find(k=>k.textContent===q.ans[0]); b.click(); }
else { const btn=[...document.querySelectorAll('#keyboard .key')]; String(q.ans[0]).replace('-','').split('').forEach(ch=>{const k=btn.find(b=>b.textContent===ch); if(k)k.click();});
       if(String(q.ans[0]).charAt(0)==='-'){const k=btn.find(b=>b.textContent==='−');if(k)k.click();}
       const s=btn.find(b=>b.textContent==='提交'); if(s)s.click(); }
await sleep(400);
out.gain=S.myScore;
out.pendingNow=D.data().pending?D.data().pending.foe:'none';
// 速胜结算：把敌方压到落后 2000 满 10 秒不方便，直接调 finish（公式另测）
S.elapsed=18;D.finish('ko-win');
await sleep(2200);
out.winTitle=$('rrTitle').textContent;
out.winCup=$('rrCupRow').textContent;
out.winCups=D.data().cups;
out.pendingAfterWin=D.data().pending;
$('rrBackBtn').click();await sleep(150);
out.lobby=$('rankedScreen').style.display;
out.lobbyCup=$('rlCupText').textContent;
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
