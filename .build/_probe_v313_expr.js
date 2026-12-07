(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await wait(300);
  const original=rankPlayerScore;
  function snap(score){
    rankPlayerScore=function(){return score;};
    renderRank();
    const rows=[...document.querySelectorAll('#rankList .rank-row')].map(r=>({
      idx:r.querySelector('.rk-idx')?r.querySelector('.rk-idx').textContent:'',
      name:r.querySelector('.rk-uid')?r.querySelector('.rk-uid').textContent:'',
      score:r.querySelector('.rk-mood')?r.querySelector('.rk-mood').textContent:'',
      me:r.classList.contains('me'),
      pct:r.querySelector('.rk-pct')?r.querySelector('.rk-pct').textContent:''
    }));
    return {
      rank:rankOfScore(score), count:rows.length,
      first:rows[0], second:rows[1], last:rows[rows.length-1],
      meRows:rows.filter(x=>x.me), goldCount:rows.filter(x=>x.idx==='🥇').length,
      idxs:rows.map(x=>x.idx)
    };
  }
  const out={version:GAME_VERSION,autumn30:autumnRate(30),autumn31:autumnRate(31),
    s130100:snap(130100),s56200:snap(56200),s51900:snap(51900)};
  rankPlayerScore=original; renderRank();
  return out;
})()
