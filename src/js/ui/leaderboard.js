/* ================= v1.2.0 全球排行榜（按宠物等级，娱乐向） ================= */
// 总人数 n：由关卡人数分布反推（过40关及以上的 634083 人 = 前 0.6%）
const RANK_N=105680504;
// 固定前20名（原始分数保留作分布锚点）：25680→25570，换算成新等级约 320→310
const RANK_TOP20=[
  ['3972',25680],['3123',25670],['1904',25660],['8652',25650],['4478',25650],
  ['3265',25630],['9013',25630],['6739',25630],['2580',25610],['7146',25610],
  ['3892',25610],['5407',25610],['8264',25590],['1938',25590],['4675',25590],
  ['9502',25590],['6281',25590],['3059',25570],['7814',25570],['2496',25570]
];
// 旧等级心情上限（历史分布锚点，仅用于把旧分数换成旧等级再继承）
function rankLevelCap(L){
  if(L<=9) return [0,125,150,175,200,250,500,1000,3000,8000][L];
  if(L<=14) return 18000+L*200;
  if(L<=19) return 18300+L*180;
  if(L<=24) return 18700+L*160;
  if(L<=29) return 19200+L*140;
  if(L<=34) return 19800+L*120;
  if(L<=39) return 20500+L*100;
  if(L<=44) return 21300+L*80;
  if(L<=49) return 22200+L*60;
  if(L<=54) return 23200+L*40;
  if(L<=59) return 23750+L*30;
  if(L<=64) return 24350+L*20;
  if(L<=69) return 25000+L*10;
  return 25700;
}
function moodToOldLevel(m){
  let L=1;
  for(let i=1;i<=70;i++){ if(rankLevelCap(i)<=m) L=i; else break; }
  return L;
}
// 旧分数 → 新等级（继承映射）
function moodToRankLevel(m){ return inheritLevel(moodToOldLevel(m)); }
// 新等级 → 旧等级（反推，用于名次分布）
function rankLevelToOld(L){
  for(let old=1;old<=10;old++) if(PET_INHERIT[old-1]===L) return old;
  if(L>30) return Math.max(10,Math.round((L-30)/5)+10);
  return 10;
}
function rankCnt(k){
  if(k>=95&&k<=97) return 1;
  if(k>=81&&k<=94) return 96-k;
  if(k>=71&&k<=80) return 18*Math.pow(1.2,80-k);
  if(k>=51&&k<=70) return rankCnt(71)*Math.pow(1.25,71-k);
  if(k>=41&&k<=50) return rankCnt(51)*Math.pow(1.35,51-k);
  return 0;
}
function rankPassed(k){
  let s=0; for(let j=k+1;j<=97;j++) s+=rankCnt(j);
  return Math.round(s)+1;
}
// 名次（越小越强）：按宠物等级反推旧等级再走关卡分布
function rankOfLevel(level,n){
  n=n||RANK_N;
  const L=Math.max(1,Math.floor(Number(level)||1));
  const oldLv=rankLevelToOld(L);
  if(oldLv<=11) return Math.round(n*0.006);
  let r=rankPassed(oldLv+29);
  // v2.2.6：同一旧等级覆盖 5 个新等级，round 会把 284/285 都判成旧61 → 同为第18名。
  // 按新等级在该组内做线性细分：组内越高名次越前，低于整组时顺延到下一档。
  if(L>30){
    const lo=Math.max(30,(oldLv-10)*5+30-2), hi=lo+5;
    const next=rankPassed(oldLv+28);   // 低一档旧等级的名次（数值更大）
    const f=Math.max(0,Math.min(1,(hi-1-L)/5));
    r=r+(next-r)*f;
  }
  return Math.max(1,Math.round(r));
}
function pctOfLevel(level,n){
  n=n||RANK_N;
  const pct=(1-rankOfLevel(level,n)/n)*100;
  return Math.min(99.99,Math.round(pct*100)/100);
}
function fmtRank(r){ return Math.max(1,Math.round(r)).toLocaleString('zh-CN'); }
/* ================= v3.1.0 排行榜重做：30000 名 + 分段线性分数曲线 ================= */
// 分数曲线锚点（名次, 分数）；未写出的名次在相邻锚点间线性插值。
// 1 名 60000，30000 名 0；25000 名附近的大断层对应「没打过终极」的玩家。
const RANK310_N=30000;
const RANK310_ANCHORS=[
  [1,60000],[2,58000],[3,56700],[4,56200],[5,55900],[6,55500],[7,55200],[8,55000],[9,54900],[10,54800],
  [11,54500],[12,54300],[13,54000],[14,53600],[15,53400],[16,53100],[17,52800],[18,52400],[19,52200],[20,52000],
  [21,51900],[22,51800],[23,51700],[24,51600],[30,51000],[31,50900],[32,50900],[33,50800],[34,50800],[50,50000],
  [110,46000],[350,42000],[750,40000],[1630,38000],[2670,36000],[3990,34000],[5590,32000],[7570,30000],
  [10950,28000],[15230,26000],[19970,24000],[23030,22000],[24110,20000],[25070,18000],
  [25114,17900],[25154,17800],[25190,17700],[25220,17600],[25243,17500],[25261,17400],[25274,17300],
  [25282,17200],[25286,17100],[25288,17000],[25290,16900],[25291,16700],[25292,16400],[25293,16000],
  [25294,15300],[25295,14000],[25296,11700],[25297,9400],[25298,7300],[25299,6000],[25300,4500],
  [25301,4400],[25302,4200],[25303,4000],[25308,3900],[25309,3600],[25310,3500],[25324,3300],
  [25325,3200],[25326,3000],[25800,2900],[25801,2800],[25802,2700],[25803,2500],[25804,2200],
  [25805,1900],[25806,1600],[25807,1500],[25808,1400],[25809,1300],[25810,1100],[25811,1000],
  [25813,900],[25814,800],[25827,700],[25860,600],[25941,500],[26250,400],[26930,300],[27800,200],
  [28800,100],[30000,0]
];
// 名次 → 分数（线性插值）
function rankScoreAt(rank){
  const A=RANK310_ANCHORS;
  const r=Math.max(1,Math.min(RANK310_N,Math.round(Number(rank)||1)));
  if(r<=A[0][0]) return A[0][1];
  if(r>=A[A.length-1][0]) return A[A.length-1][1];
  for(let i=0;i<A.length-1;i++){
    const a=A[i], b=A[i+1];
    if(r>=a[0]&&r<=b[0]) return a[1]===b[1]?a[1]:Math.round(a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0]));
  }
  return 0;
}
// 分数 → 名次（线性插值反查，分数越高名次越小）
function rankOfScore(score){
  const A=RANK310_ANCHORS;
  const v=Math.max(0,Math.round(Number(score)||0));
  if(v>=A[0][1]) return 1;
  for(let i=0;i<A.length-1;i++){
    const a=A[i], b=A[i+1];
    if(v<=a[1]&&v>=b[1]){
      if(a[1]===b[1]) return a[0];
      return Math.max(1,Math.min(RANK310_N,Math.round(a[0]+(b[0]-a[0])*(a[1]-v)/(a[1]-b[1]))));
    }
  }
  return RANK310_N;
}
// 玩家分数 =（最高达到终极挑战关卡 + 猫等级）× 100（公式不显示在游戏里）
function rankPlayerScore(){
  let stage=0;
  try{ stage=Number(ultLoad().maxStage)||0; }catch(e){}
  const lv=Number(loadV7().petLevel)||1;
  return (stage+lv)*100;
}
function rankPlayerName(){
  return String(settings.username||'玩家').replace(/[<>]/g,'').trim().slice(0,12)||'玩家';
}
// 前 20 名：分数取曲线 1-20 名；第 2-20 名中固定挑 10 个换成编造的合规名字
const RANK310_TOP20=[
  ['用户3972****',60000],
  ['Nova',58000],
  ['Echo',56700],
  ['用户3123****',56200],
  ['Orion',55900],
  ['用户1904****',55500],
  ['Zephyr',55200],
  ['Cobalt',55000],
  ['用户8652****',54900],
  ['Summit',54800],
  ['用户4478****',54500],
  ['Vertex',54300],
  ['用户3265****',54000],
  ['Lumen',53600],
  ['用户9013****',53400],
  ['Atlas',53100],
  ['用户6739****',52800],
  ['Quartz',52400],
  ['用户2580****',52200],
  ['Pulse',52000]
];
function rankMedal(r){ return r===1?'🥇':r===2?'🥈':r===3?'🥉':String(r)+'.'; }
function rankEscape(t){ return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function renderRank(){
  const box=document.getElementById('rankList');
  if(!box) return;
  const myScore=rankPlayerScore(), myRank=rankOfScore(myScore), myName=rankPlayerName();
  const pct=Math.max(0,Math.min(99.99,Math.round((1-myRank/RANK310_N)*10000)/100));
  const row=(rank,name,score,me)=>{
    const medal=rank<=3?' medal':'';
    return '<div class="rank-row'+(me?' me':'')+'"><span class="rk-idx'+medal+'">'+rankMedal(rank)+'</span>'
      +(me?'<span class="rk-pct">(超过'+pct.toFixed(2)+'%)</span>':'')
      +'<span class="rk-uid">'+rankEscape(name)+'</span><span class="rk-mood">'+score.toLocaleString('zh-CN')+'</span></div>';
  };
  /* v3.1.3：玩家挤进前 20 时占据自己的名次，原榜单从该名次起整体后移一位，
     原第 20 名被顶出列表；不再出现两个第 1 名。玩家在 20 名开外时仍追加在自己名次。 */
  let html='';
  for(let rank=1;rank<=RANK310_TOP20.length;rank++){
    if(rank===myRank){ html+=row(rank,myName,myScore,true); continue; }
    const idx=rank<myRank?rank-1:rank-2;
    if(idx>=0&&idx<RANK310_TOP20.length) html+=row(rank,RANK310_TOP20[idx][0],RANK310_TOP20[idx][1],false);
  }
  if(myRank>RANK310_TOP20.length) html+=row(myRank,myName,myScore,true);
  box.innerHTML=html;
}

