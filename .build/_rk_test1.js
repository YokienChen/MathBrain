(async()=>{ try{
  const out={};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const $=id=>document.getElementById(id);
  out.hasRanked=typeof window.Ranked==='object';
  if(!out.hasRanked) return out;
  const D=window.Ranked.__dev;
  out.dev=!!D;
  // 1) 入口
  out.entryVisible=!!($('rankedEntry')&&$('rankedEntry').offsetHeight>0);
  out.entrySub=$('reSub')?$('reSub').textContent:'';
  // 2) 进大厅
  $('rankedEntry').click();
  await sleep(120);
  out.lobbyShown=$('rankedScreen').style.display==='flex';
  out.lobbyTier=$('rlTierName').textContent+'/'+$('rlSubName').textContent+'/'+$('rlRibbon').textContent;
  out.lobbyCup=$('rlCupText').textContent;
  out.lobbySeason=$('rlSeasonLine').textContent;
  out.iconSrcLen=($('rlIcon').src||'').length;
  // 3) 换几个奖杯值看段位映射
  const pos=[];
  [0,99,100,399,400,1400,1600,2499,2500,3399,3400,4999,5000,6499,6500,7499,7500,7999,8000,8599,8600,9299,9300,9999,10000].forEach(c=>{
    const p=D.posOf(c); pos.push(c+':'+p.t+'-'+p.s+'('+p.idx+')'+(p.next===null?'':'=>'+p.next));
  });
  out.pos=pos.join(' | ');
  // 4) k 值
  out.k=[0,400,1600,2500,3400,5000,6500,7500,8000,8200].map(c=>c+':'+D.kOf(c)).join(' ');
  // 5) 题型覆盖
  const cnt={};
  [0,50,120,300,400,800,1400,1600,1900,2200,2500,2800,3100,3400,4600,5000,6000,6500,7500,8000,8600,9300,10000].forEach(c=>{
    for(let i=0;i<40;i++){
      const q=D.gen(c);
      const key=c+'#'+q.kind;
      cnt[key]=(cnt[key]||0)+1;
      if(!q.html||!q.ans||!q.ans.length) { cnt['ERR']=(cnt['ERR']||0)+1; }
    }
  });
  out.types=Object.keys(cnt).sort().join(',');
  // 6) 开战（跳过匹配动画）
  $('rankedFightSkip')||0;
  D.beginBattle();
  await sleep(180);
  out.battleShown=document.getElementById('gameScreen').className;
  out.hudVisible=$('rankedHud').offsetHeight>0;
  out.clock=$('rkClock').textContent;
  out.lifeBarHidden=document.querySelector('.life-bar-wrap').offsetHeight===0;
  out.pauseHidden=$('pauseBtn').offsetHeight===0;
  out.stageHidden=document.querySelector('.game-header').offsetHeight===0;
  out.q1=document.getElementById('problemText').textContent.slice(0,60);
  out.foeName=$('rkFoeName').textContent;
  out.myName=$('rkMeName').textContent;
  out.boxCount=document.querySelectorAll('#rkBoxes .eq-box').length;
  // 7) 答对一题
  const S=D.state;
  const fill=()=>{ S.q.ans.forEach((v,i)=>{ S.inputs[i]=v; }); };
  fill();
  const before=S.myScore;
  D.grade();
  await sleep(400);
  out.afterOne=S.myScore;
  out.gain=S.myScore-before;
  out.gainInRange=(out.gain>=1000&&out.gain<=2000);
  // 8) 答错一次，再看得分
  S.inputs=S.q.ans.map(()=> '-999');
  D.grade();
  await sleep(50);
  out.wrongCount=S.wrong;
  out.qSame=!!S.q;
  // 9) 拔河条
  S.myScore=4000; S.foeScore=0; D.renderHud();
  out.tugNode=parseFloat($('rkTugNode').style.left);
  S.myScore=0; S.foeScore=0; D.renderHud();
  out.tugMid=parseFloat($('rkTugNode').style.left);
  // 10) 直接结算（1v1 靠分数赢）
  S.myScore=3000; S.foeScore=1000; S.elapsed=100;
  D.finish('score-win');
  await sleep(200);
  out.resultShown=$('rankedResultScreen').style.display;
  out.rrTitle=$('rrTitle').textContent;
  out.rrCup=$('rrCupRow').textContent;
  out.rrNum=$('rrNum').textContent;
  out.cupsAfter=D.data().cups;
  await sleep(2600);
  out.itemsShown=[...document.querySelectorAll('#rankedResultScreen .rr-item')].map(e=>e.classList.contains('show')?1:0).join('');
  return JSON.stringify(out);
 }catch(e){ return JSON.stringify({ERR:String(e&&e.stack||e),stage:1}); } })()
