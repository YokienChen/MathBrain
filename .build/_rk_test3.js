(async()=>{try{
const out={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));const $=id=>document.getElementById(id);
const D=Ranked.__dev,S=D.state;
const d=D.data();d.cups=1600;d.maxCups=1600;d.ever=[true,true,true,false,false,false,false,false];d.subSeen=[0,1,2,3,4,5,6,7,8,9,10];D.save();
D.beginBattle();await sleep(150);
// 找一道比大小题
let n=0;while(S.q.kind!=='cmp'&&n++<80)D.ask();
out.cmpQ=S.q&&S.q.kind==='cmp'?S.q.html.replace(/<[^>]+>/g,''):'none';
out.kbKeys=[...document.querySelectorAll('#keyboard .key')].map(b=>b.textContent).join('');
let wrongBtn=S.q.ans[0]==='>'?'<':'>';
[...document.querySelectorAll('#keyboard .key')].find(b=>b.textContent===wrongBtn).click();
await sleep(120);
out.wrongThen={wrong:S.wrong,score:S.myScore};
[...document.querySelectorAll('#keyboard .key')].find(b=>b.textContent===S.q.ans[0]).click();
await sleep(350);
out.afterRight={score:S.myScore,qChanged:!!S.q};
// 让敌方领先后被 KO（模拟）
S.myScore=0;S.foe.score=3600;S.foe._prev=1e9;
await sleep(500);
out.foeLead=S.foeScore;
// 快进：直接结算失败
S.elapsed=70;D.finish('ko-lose');
await sleep(260);
out.loseTitle=$('rrTitle').textContent;
out.loseCup=$('rrCupRow').textContent;
out.cupsNow=D.data().cups;
await sleep(2200);
// 返回大厅
$('rrBackBtn').click();
await sleep(200);
out.lobbyShown=$('rankedScreen').style.display;
out.lobbyCup=$('rlCupText').textContent;
// 回主菜单看入口
$('rankedBackBtn').click();
await sleep(150);
out.entryText=$('reSub').textContent;
out.startShown=$('startScreen').style.display;
// 再进排位确认无残留
$('rankedEntry').click();await sleep(120);
out.again=$('rankedScreen').style.display;
return JSON.stringify(out);}catch(e){return JSON.stringify({ERR:String(e&&e.stack||e)});}})()
