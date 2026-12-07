(async()=>{ try{
  const out={};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const $=id=>document.getElementById(id);
  const D=window.Ranked.__dev, S=D.state;
  const coinsOf=()=>loadV7().coins;

  /* ---- A. 大段位升级 + 首次小段位金币 ---- */
  const d=D.data();
  d.cups=3380; d.maxCups=3380;
  d.ever=[true,true,true,true,false,false,false,false];
  d.subSeen=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15];
  D.save();
  D.beginBattle();
  await sleep(160);
  out.limit=S.limit;
  out.clock=$('rkClock').textContent;
  out.cat=$('catBubble').textContent;
  const c0=coinsOf();
  S.myScore=2500; S.foeScore=0; S.elapsed=25;
  D.finish('ko-win');
  await sleep(260);
  out.rrTitle=$('rrTitle').textContent;
  out.cupRow=$('rrCupRow').textContent;
  out.cupsA=D.data().cups;
  out.coinGain=coinsOf()-c0;
  out.progNum=$('rrNum').textContent;
  await sleep(2400);
  out.tierUpShown=$('tierUpOverlay').classList.contains('show');
  out.resultHiddenThen=$('rankedResultScreen').style.display;
  await sleep(900);
  out.slam=$('tierUpIcon').classList.contains('slam');
  await sleep(700);
  out.tierUpText=$('tierUpText').textContent;
  await sleep(1800);
  out.tierUpGone=!$('tierUpOverlay').classList.contains('show');
  out.resultBack=$('rankedResultScreen').style.display;
  out.everArr=D.data().ever.join('');

  /* ---- B. 传奇模式：10 人混战 + 末位淘汰 ---- */
  const d2=D.data();
  d2.cups=8000; d2.maxCups=8000; d2.ever[7]=true; d2.subSeen=[0];
  D.save();
  $('rankedResultScreen').style.display='none';
  D.beginBattle();
  await sleep(200);
  out.legend=S.legend;
  out.players=S.players.length;
  out.rankText=$('rkRank').textContent;
  out.clock2=$('rkClock').textContent;
  const rhRow=document.querySelector('#rankedHud .rh-row');
  out.rowHidden=rhRow?rhRow.offsetHeight===0:null;
  S.myScore=0;
  S.startMs=Date.now()-61200; S.lastEl=0;
  await sleep(600);
  out.legendActive=S.active;
  out.legendTitle=$('rrTitle').textContent;
  out.legendRank=$('rrRankRow').textContent;
  out.legendCup=$('rrCupRow').textContent;
  out.cupsB=D.data().cups;
  out.toast=$('milestoneToast').textContent;

  /* ---- C. 赛季重置（纯函数） ---- */
  const fake={cups:5000,seasonKey:'2025-11',maxCups:5200,maxIdx:20,subSeen:[0],
              ever:[true,true,true,true,true,true,true,true],history:[]};
  const changed=D.rollSeason(fake,D.seasonEndOf(Date.now())-1000);
  out.seasonChanged=changed;
  out.seasonCups=fake.cups;
  out.seasonHist=fake.history.length?fake.history[0].s+'/'+fake.history[0].tier+'/'+fake.history[0].sub+'/'+fake.history[0].cups:'-';
  out.seasonEver7=fake.ever[7];
  const fake2={cups:2000,seasonKey:'2025-11',maxCups:2100,maxIdx:12,subSeen:[0],ever:[true,true,true,false,false,false,false,false],history:[]};
  D.rollSeason(fake2,Date.now());
  out.seasonLowCups=fake2.cups;
  out.keyNow=D.seasonKeyOf(D.seasonStartOf(Date.now()));
  out.remainH=Ranked.seasonRemainMs()/3600000;

  return JSON.stringify(out);
 }catch(e){ return JSON.stringify({ERR:String(e&&e.stack||e)}); } })()
