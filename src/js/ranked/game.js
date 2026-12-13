/* ==========================================================================
   v4.2.0 排位战模式
   —— 段位 / 小段位 / 匹配动画 / 拔河条 / 奖杯 / 赛季 / 传奇模式
   ========================================================================== */
const Ranked=(function(){
'use strict';

/* ---------------- 段位表 ---------------- */
const TIERS=[
  {name:'快乐儿童',subs:['学前班','小班','中班','大班'],icon:0},
  {name:'嬉皮少年',subs:['一年级','二年级','三年级','四年级','五年级','六年级'],icon:1},
  {name:'忙碌初中',subs:['初一','初二','初三'],icon:2},
  {name:'森严高中',subs:['高一','高二','高三'],icon:3},
  {name:'开放大学',subs:['大一','大二','大三','大四'],icon:4},
  {name:'苦逼研究生',subs:['硕士','博士','博士后'],icon:5},
  {name:'龙神院士',subs:['院士','副院长','院长'],icon:6},
  {name:'最强大脑',subs:['半决赛','季军','亚军','冠军'],icon:7}
];
/* 每个小段位的奖杯起点（同段位内升一小段所需总奖杯） */
const SUB_CUPS=[
  [0,50,100,150],
  [200,300,400,500,600,700],
  [800,950,1100],
  [1250,1400,1550],
  [1700,1900,2100,2300],
  [2500,2750,3000],
  [3250,3500,3750],
  [4000,4300,4650,5000]
];
/* 首次到达该小段位奖励金币（赛季重置不清空已达标记） */
const SUB_COIN=[
  [0,250,250,250],
  [500,500,500,500,500,500],
  [750,750,750],
  [1000,1000,1000],
  [1250,1250,1250,1250],
  [1500,1500,1500],
  [2000,2000,2000],
  [3000,4000,5000,6000]
];
const LOSS_K=[0,0.4,0.7,0.9,1,1.05,1.1,1.5];     // 失败扣除对方所得 × k（v4.2.0 最强大脑 1v1 = 1.5）
/* v4.2.0：淘汰赛前 7 段名次奖杯表（用户给定，按段位从低到高、第 1~10 名） */
const TOURNEY_DELTA=[
  [59,44,30,17,10,7,4,2,1,0],
  [59,44,28,14,4,-4,-8,-12,-16,-20],
  [59,40,24,10,2,-5,-12,-20,-26,-32],
  [50,35,20,8,1,-6,-14,-22,-28,-34],
  [50,35,20,5,0,-8,-15,-23,-29,-35],
  [48,33,18,5,0,-8,-15,-23,-29,-35],
  [46,32,17,5,0,-8,-15,-23,-29,-35]
];
const LEGEND_DELTA=[32,25,10,3,0,-8,-15,-25,-30,-40];   // 最强大脑（第 8 段）沿用原表
/* v4.1.2：5000 杯以上，每 +200 杯按名次追加扣杯；前三名有保底（奖杯尺度整体减半） */
const LEGEND_EXTRA=[1,1,1,1,2,2,3,3,4,4];
function legendDelta(cups,rank){
  const c=Math.max(0,Math.round(Number(cups)||0));
  const t=posOf(c).t;
  const i=clamp(rank-1,0,9);
  if(t<TOURNEY_DELTA.length) return TOURNEY_DELTA[t][i];
  /* 最强大脑：基础名次表 + 高杯追加扣杯 */
  const steps=Math.max(0,Math.floor((c-5000)/200));
  let d=LEGEND_DELTA[i]-steps*LEGEND_EXTRA[i];
  if(i===0) d=Math.max(20,d);
  else if(i===1) d=Math.max(15,d);
  else if(i===2) d=Math.max(0,d);
  return d;
}
/* v4.2.0：最强大脑段 1v1 的加/减奖杯按正常算法的 2/3 结算 */
function duelScale(delta,k){ return k===7?Math.round(delta*2/3):delta; }
const RK_KEY='mathbrain_ranked_v1';
const SEASON_LOCK_MS=5*60*1000;

const SUB_BASE=[],SUB_FLAT=[];
(function(){
  let acc=0;
  TIERS.forEach((t,ti)=>{
    SUB_BASE.push(acc);
    t.subs.forEach((s,si)=>{ SUB_FLAT.push((SUB_COIN[ti]&&SUB_COIN[ti][si])||0); });
    acc+=t.subs.length;
  });
  SUB_BASE.total=acc;
})();
const NSUB=SUB_BASE.total;

/* ---------------- 小工具 ---------------- */
const $=id=>document.getElementById(id);
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function gauss(){
  let u=0,v=0;
  while(u===0) u=Math.random();
  while(v===0) v=Math.random();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
}
function tierIcon(t){ return (t===7||t===undefined)?RANK_ICON_BRAIN:(RANK_ICON_JPEG[t]||RANK_ICON_JPEG[0]); }

/* ---------------- 奖杯 → 段位定位 ---------------- */
function posOf(cups){
  let c=Math.max(0,Math.round(Number(cups)||0));
  for(let t=TIERS.length-1;t>=0;t--){
    const arr=SUB_CUPS[t];
    if(c>=arr[0]){
      let s=0;
      for(let i=0;i<arr.length;i++) if(c>=arr[i]) s=i;
      let next;
      if(s+1<arr.length) next=arr[s+1];
      else if(t+1<TIERS.length) next=SUB_CUPS[t+1][0];
      else next=null;
      return {t:t,s:s,idx:SUB_BASE[t]+s,start:arr[s],next:next};
    }
  }
  return {t:0,s:0,idx:0,start:0,next:50};
}
function posText(p){ return TIERS[p.t].name+' · '+TIERS[p.t].subs[p.s]; }
function posFromIdx(i){
  for(let t=TIERS.length-1;t>=0;t--){
    if(i>=SUB_BASE[t]) return {t:t,s:i-SUB_BASE[t]};
  }
  return {t:0,s:0};
}
/* 对手速率 k（v4.1.2：奖杯尺度减半，数值不变）
   —— 高中及以下统一 0.06；
   —— 大学四小段 0.035 / 0.038 / 0.041 / 0.044（题目变难，对手相应放缓）；
   —— 硕士 0.047、博士 0.052、博士后 0.055；院士 0.058、副院长 0.062、院长 0.066；
   —— 最强大脑数值不变：4000 杯起每 +100 杯 +0.002（半决赛 0.07 … 5000 杯 0.09），
      5000 杯以上每 +100 杯 ×1.02。 */
const K_SUB=[
  [0.060,0.060,0.060,0.060],              // 快乐儿童
  [0.060,0.060,0.060,0.060,0.060,0.060],  // 嬉皮少年
  [0.060,0.060,0.060],                    // 忙碌初中
  [0.060,0.060,0.060],                    // 森严高中
  [0.035,0.038,0.041,0.044],              // 开放大学
  [0.047,0.052,0.055],                    // 苦逼研究生
  [0.058,0.062,0.066]                     // 龙神院士
];
function kOf(cups){
  const c=Math.max(0,Math.round(Number(cups)||0));
  if(c>=5000) return Math.round(0.09*Math.pow(1.02,Math.floor((c-5000)/100))*100000)/100000;
  if(c>=4000) return Math.round((0.07+0.002*Math.floor((c-4000)/100))*1000)/1000;
  const p=posOf(c);
  const row=K_SUB[p.t];
  const v=row?(row[p.s]!==undefined?row[p.s]:row[row.length-1]):0.06;
  return v;
}

/* ---------------- 存档 ---------------- */
let DATA=null;
function defaultData(){
  return {cups:0,seasonKey:'',maxCups:0,maxIdx:0,subSeen:[0],
          ever:[true,false,false,false,false,false,false,false],history:[],
          pending:null,rkKeyDone:false};   // v4.5.0：rkKeyDone=段位钥匙补发标记（一次性）
}
function loadData(){
  let raw=null;
  try{ if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(RK_KEY); }catch(e){}
  if(!raw){ try{ raw=localStorage.getItem(RK_KEY); }catch(e){} }
  let o=null;
  try{ o=raw?JSON.parse(raw):null; }catch(e){ o=null; }
  const d=defaultData();
  if(o&&typeof o==='object'&&!Array.isArray(o)){
    d.cups=Math.max(0,Math.round(Number(o.cups)||0));
    d.seasonKey=typeof o.seasonKey==='string'?o.seasonKey:'';
    d.maxCups=Math.max(0,Math.round(Number(o.maxCups)||0));
    d.maxIdx=Math.max(0,Math.floor(Number(o.maxIdx)||0));
    d.subSeen=(Array.isArray(o.subSeen)?o.subSeen:[]).filter(x=>Number.isInteger(x)&&x>=0&&x<NSUB);
    if(!d.subSeen.length) d.subSeen=[0];
    d.rkKeyDone=(o.rkKeyDone===true);   // v4.5.0：段位钥匙补发标记
    d.ever=(Array.isArray(o.ever)?o.ever:[]).map(x=>!!x);
    while(d.ever.length<8) d.ever.push(false);
    d.ever[0]=true;
    d.history=(Array.isArray(o.history)?o.history:[]).filter(h=>h&&typeof h==='object').slice(0,80).map(h=>({
      s:String(h.s||''),tier:String(h.tier||''),sub:String(h.sub||''),cups:Math.max(0,Math.round(Number(h.cups)||0))
    }));
    const pd=o.pending;
    if(pd&&typeof pd==='object'){
      d.pending={foe:Math.max(0,Math.round(Number(pd.foe)||0)),
                 my:Math.max(0,Math.round(Number(pd.my)||0)),
                 legend:!!pd.legend};
    }
  }
  DATA=d;
  rollSeason(d,Date.now());
  return d;
}
function saveData(){
  if(!DATA) return;
  const s=JSON.stringify(DATA);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(RK_KEY,s); }catch(e){}
  try{ localStorage.setItem(RK_KEY,s); }catch(e){}
}

/* ---------------- 赛季 ---------------- */
function seasonStartOf(ts){
  const d=new Date(ts), y=d.getFullYear(), m=d.getMonth();
  let s=new Date(y,m,1,3,0,0,0).getTime();
  if(ts<s) s=new Date(y,m-1,1,3,0,0,0).getTime();
  return s;
}
function seasonEndOf(startTs){
  const d=new Date(startTs);
  return new Date(d.getFullYear(),d.getMonth()+1,1,3,0,0,0).getTime();
}
function seasonKeyOf(startTs){
  const d=new Date(startTs);
  return d.getFullYear()+'-'+(d.getMonth()+1);
}
function seasonLabelOf(key){
  const a=String(key||'').split('-');
  if(a.length<2) return String(key||'');
  return a[0]+'年'+Number(a[1])+'月';
}
function seasonRemainMs(){ return seasonEndOf(seasonStartOf(Date.now()))-Date.now(); }
function seasonLocked(){ return seasonRemainMs()<SEASON_LOCK_MS; }
function rollSeason(d,now){
  const cur=seasonStartOf(now), key=seasonKeyOf(cur);
  if(d.seasonKey===key) return false;
  const first=!d.seasonKey;
  if(!first){
    // 记录刚结束赛季的最高成绩
    const mx=Math.max(d.cups,d.maxCups);
    const p=posOf(mx);
    d.history.unshift({s:seasonLabelOf(d.seasonKey),tier:TIERS[p.t].name,sub:TIERS[p.t].subs[p.s],cups:mx});
    if(d.history.length>80) d.history.length=80;
    if(d.cups>=1700) d.cups=Math.min(3750,1700+Math.round((d.cups-1700)/2));
    d.ever[7]=false;                       // 新赛季可重新触发「最强大脑」大段位动画
  }
  d.seasonKey=key;
  d.maxCups=Math.max(d.cups,d.maxCups);
  d.maxIdx=Math.max(d.maxIdx,posOf(d.cups).idx);
  saveData();
  return !first;
}

/* ---------------- 出题：基础 ---------------- */
function numQ(html,ans,label){
  return {kind:'num',html:html,ans:[String(ans)],labels:label?[label]:null};
}
function signStr(v){ return v>=0?('+ '+v):('− '+(-v)); }

/* 加减 */
function qAdd10(){
  if(Math.random()<0.5){
    const a=ri(1,8), b=ri(1,10-a);
    return numQ(a+' + '+b,a+b);
  }
  const a=ri(2,10), b=ri(1,a);
  return numQ(a+' − '+b,a-b);
}
/* v4.0.3：小班 / 中班只出 20 以内加减 */
function qAdd20(){
  if(Math.random()<0.5){
    const a=ri(1,18), b=ri(1,20-a);
    return numQ(a+' + '+b,a+b);
  }
  const a=ri(2,20), b=ri(1,a);
  return numQ(a+' − '+b,a-b);
}
/* v4.0.3：大班只出 40 以内加减 */
function qAdd40(){
  if(Math.random()<0.5){
    const a=ri(1,38), b=ri(1,40-a);
    return numQ(a+' + '+b,a+b);
  }
  const a=ri(2,40), b=ri(1,a);
  return numQ(a+' − '+b,a-b);
}
function qAdd100(){
  if(Math.random()<0.5){
    const a=ri(10,90), b=ri(1,100-a);
    return numQ(a+' + '+b,a+b);
  }
  const a=ri(11,100), b=ri(1,a-1);
  return numQ(a+' − '+b,a-b);
}
/* 两到三位数加减；needThree=true 时至少一个操作数为三位（4-6 年级排除两位数加减） */
function qAddBig(needThree){
  const mkThree=()=>ri(100,999);
  const mkTwo=()=>ri(11,99);
  let a,b;
  if(Math.random()<0.5){
    a=needThree?mkThree():(Math.random()<0.5?mkThree():mkTwo());
    b=Math.random()<0.5?mkThree():mkTwo();
    if(needThree&&a<100&&b<100) b=mkThree();
    return numQ(a+' + '+b,a+b);
  }
  a=needThree?mkThree():(Math.random()<0.5?mkThree():mkTwo());
  b=Math.random()<0.5?mkThree():mkTwo();
  if(needThree&&a<100&&b<100) b=mkThree();
  if(a<b){ const t=a;a=b;b=t; }
  return numQ(a+' − '+b,a-b);
}
/* 乘法 */
/* v4.0.8：乘法两端都不许以 0 结尾（20×30 这类送分题全禁） */
function riNZ(lo,hi){
  lo=Math.ceil(lo); hi=Math.floor(hi);
  let v=ri(lo,hi);
  if(v%10===0){ if(v+1<=hi) v+=1; else if(v-1>=lo) v-=1; }
  return v;
}
function qMul11(){ const a=ri(2,9),b=ri(2,9); return numQ(a+' × '+b,a*b); }
function qMul12(){ const a=ri(2,9),b=riNZ(11,99); return numQ(a+' × '+b,a*b); }
function qMul22(){ const a=riNZ(11,30),b=riNZ(11,30); return numQ(a+' × '+b,a*b); }
/* v4.0.6：11~99 的乘法，至少有一个因数 ≥ minOne（初三 30，高中及以上 50） */
function qMul22Wide(minOne){
  const mo=minOne||30;
  let a=riNZ(11,99),b=riNZ(11,99);
  if(a<mo&&b<mo){
    if(Math.random()<0.5) a=riNZ(mo,99); else b=riNZ(mo,99);
  }
  return numQ(a+' × '+b,a*b);
}
/* v4.0.5：三位×三位因数上限分段——高中 <200，大学及以上 <500 */
function qMul33(max){
  const hi=Math.max(101,Math.min(999,Math.round(max||999)));
  const a=riNZ(101,hi),b=riNZ(101,hi);
  return numQ(a+' × '+b,a*b);
}

/* 一元一次：ax + b = c */
function qEq1(){
  const a=ri(2,9), x=ri(-15,15), b=ri(-30,30);
  const c=a*x+b;
  let s=a+'x';
  if(b>0) s+=' + '+b;
  else if(b<0) s+=' − '+(-b);
  s+=' = '+c;
  return numQ(s,x,'x');
}
/* 一元二次：a(x−r1)(x−r2)=0 展开 */
function eq2Text(a,r1,r2){
  const b=-a*(r1+r2), c=a*r1*r2;
  let s=(a===1?'x²':a+'x²');
  if(b>0) s+=' + '+(b===1?'':b)+'x';
  else if(b<0) s+=' − '+(b===-1?'':(-b))+'x';
  if(c>0) s+=' + '+c;
  else if(c<0) s+=' − '+(-c);
  return s+' = 0';
}
/* v4.0.11：方程解按大小设硬上限——第 1 大 ≤ 30、第 2 大 ≤ 15、第 3 大 ≤ 3 */
const ROOT_CAP=[30,15,3];
const EQ_COEF_CAP=500;      // v4.0.13：一元二次各项系数 |a|/|b|/|c| ≤ 500
function qEq2(rmin,rmax,aLv){
  // 大根 ≤30，较小根（第 2 大）≤15；先定大根再在其下方取小根，天然不重根
  const hiMax=Math.min(rmax,ROOT_CAP[0]);
  for(let att=0;att<80;att++){
    const hi=ri(Math.min(rmin+1,hiMax),hiMax);
    const loCap=Math.min(hi-1,ROOT_CAP[1]);
    const lo=ri(rmin,Math.max(rmin,loCap));
    if(lo>=hi) continue;
    const a=pick(aLv||[1,1,1,2]);
    const b=-a*(hi+lo), c=a*hi*lo;
    if(Math.abs(b)>EQ_COEF_CAP||Math.abs(c)>EQ_COEF_CAP) continue;   // 系数不超 500
    const roots=(Math.random()<0.5)?[hi,lo]:[lo,hi];
    return {kind:'eq',html:eq2Text(a,roots[0],roots[1]),ans:roots.map(String),labels:['x₁','x₂']};
  }
  const a=1, hi=Math.min(hiMax,Math.max(rmin+1,5)), lo=Math.min(hi-1,Math.max(rmin,1));
  return {kind:'eq',html:eq2Text(a,hi,lo),ans:[String(hi),String(lo)],labels:['x₁','x₂']};
}
/* 三次多项式 ax³ + bx² + cx + d = 0 的题面 */
function poly3Text(a,b,c,d){
  let s=(a===1?'x³':a+'x³');
  const add=(v,u)=>{
    if(v===0) return;
    const abs=Math.abs(v);
    s+=(v>0?' + ':' − ')+((u&&abs===1)?'':abs)+u;
  };
  add(b,'x²'); add(c,'x'); add(d,'');
  return s+' = 0';
}
/* v4.1.0：一元三次 ax³ + bx² + cx + d = 0
   —— x³ 系数恒为 1（不再出 2x³）；
   —— 三个根互不相同、绝对值都在 1~9；
   —— 常数项 |d| = |r₁r₂r₃| ≤ 100（先取 r₁、r₂，再用 100/|r₁r₂| 卡住 r₃ 的上限） */
const EQ3_CAP=9;        // |根| 上限
const EQ3_DCAP=100;     // |常数项| 上限
function eq3Build(r1,r2,r3){
  const s1=r1+r2+r3, s2=r1*r2+r1*r3+r2*r3, s3=r1*r2*r3;
  const q={kind:'eq',
           html:poly3Text(1,-s1,s2,-s3),
           ans:[String(r1),String(r2),String(r3)],
           labels:['x₁','x₂','x₃']};
  q.cubic=true;                    // v4.0.10：标记一元三次，供敌方减速判定
  return q;
}
function qEq3(){
  for(let att=0;att<400;att++){
    const m1=ri(1,EQ3_CAP), m2=ri(1,EQ3_CAP);
    const r1=(Math.random()<0.5?-m1:m1), r2=(Math.random()<0.5?-m2:m2);
    if(r1===r2) continue;
    const cap=Math.min(EQ3_CAP,Math.floor(EQ3_DCAP/Math.abs(r1*r2)));
    if(cap<1) continue;                       // 理论上不会发生（|r₁r₂| ≤ 81）
    const m3=ri(1,cap), r3=(Math.random()<0.5?-m3:m3);
    if(r3===r1||r3===r2) continue;
    return eq3Build(r1,r2,r3);
  }
  return eq3Build(1,-1,2);                    // 兜底：x³ − 2x² − x + 2 = 0
}
/* 比大小已在 v4.0.8 全部移除（容易被投机取巧） */
/* 方程组：n 元一次，整数解 */
function detN(M){
  const n=M.length;
  if(n===1) return M[0][0];
  if(n===2) return M[0][0]*M[1][1]-M[0][1]*M[1][0];
  let d=0;
  for(let j=0;j<n;j++){
    const sub=[];
    for(let i=1;i<n;i++){
      const row=[];
      for(let k=0;k<n;k++) if(k!==j) row.push(M[i][k]);
      sub.push(row);
    }
    d+=((j%2)?-1:1)*M[0][j]*detN(sub);
  }
  return d;
}
function sysLineText(coef,sol){
  const vars=['x','y','z'];
  let s='',first=true;
  coef.forEach((c,i)=>{
    if(c===0) return;
    const abs=Math.abs(c);
    if(first){
      s+=(c<0?'−':'')+(abs===1?'':abs)+vars[i];
      first=false;
    }else{
      s+=(c>0?' + ':' − ')+(abs===1?'':abs)+vars[i];
    }
  });
  if(first) s+='0';
  return s+' = '+coef.reduce((t,v,i)=>t+v*sol[i],0);
}
/* v4.0.12：三元一次三行方程的 x 系数恒为 1（第一式 x + y + z = c，二三式 x + ay + bz = c），
   —— 直接相减即可消去 x，难度大降
   v4.0.13：posAll —— 12 个项（3 行 × x/y/z/常数）系数全为正，答案 0~rh；
            xPos   —— 二元一次时 x 项系数必为正 */
function qSys(n,rh,opt){
  const xOne=!!(opt&&opt.xOne);
  const posAll=!!(opt&&opt.posAll);
  const xPos=!!(opt&&opt.xPos)||xOne;
  const oneAll=!!(opt&&opt.oneAll)||xOne;
  for(let att=0;att<200;att++){
    const M=[];
    for(let i=0;i<n;i++){
      let row;
      if(oneAll&&i===0){
        row=[];
        for(let j=0;j<n;j++) row.push(1);       // 系数直接生成 1：x + y + z = …
      }else if(xOne){
        row=[1];                                // 第 2/3 式 x 系数同样为 1
        for(let j=1;j<n;j++){
          let v;
          if(posAll){ v=ri(1,3); }              // v4.0.13：全正
          else{ v=ri(-3,3); if(v===0) v=pick([-3,-2,-1,1,2,3]); }  // 不出缺项，保持三元形态
          row.push(v);
        }
      }else{
        row=[];
        for(let j=0;j<n;j++) row.push(ri(-4,4));
        if(row.every(v=>v===0)) row[ri(0,n-1)]=ri(1,4);
        if(xPos&&row[0]<=0) row[0]=ri(1,4);     // v4.0.13：x 项系数必为正
      }
      M.push(row);
    }
    if(Math.abs(detN(M))<1) continue;
    const sol=[];
    if(posAll){
      for(let j=0;j<n;j++) sol.push(ri(0,rh));
      if(sol.every(v=>v===0)) sol[ri(0,n-1)]=ri(1,rh);   // 保证常数项 > 0（12 项全正）
    }else{
      for(let j=0;j<n;j++) sol.push(ri(-rh,rh));
    }
    const lines=M.map(row=>sysLineText(row,sol));
    return {kind:'sys',n:n,html:lines.map(l=>'<span class="sys-line">'+l+'</span>').join(''),
            ans:sol.map(String),labels:['x','y','z'].slice(0,n)};
  }
  return qEq1();
}

/* v4.1.0：三元一次重构 —— 「正好 3 次运算」
   运算定义：① 整式乘某数 = 1 次；② 两式相加/相减 = 1 次；
             解出已得的一元方程、把已得未知数回代 = 不计。
   3×3 要三角化至少 3 次消元；任一次若需要「先乘再减」就变 4 次，
   所以「最少 3 次」⇔ 存在一条三次全是直接加减的路径，且没有 2 次捷径。
   模板（x 三行系数同为 a）：
     R1 = (a, b,     c)
     R2 = (a, b+s,   c+t)
     R3 = (a, b+2s,  c+u)
   路径：R2−R1 → (0,s,t)；R3−R2 → (0,s,u−t)；两式相减 → (0,0,2t−u)，得 z。
   必须排除：s/t/u 为 0（一步即得一元 → 2 次可解）、u==t（R3−R2 只剩 y）、
             2t==u（两式成比例 / det=0）、两行差只含一个变量、任意两行成比例。
   另按用户要求：三行常数 D1 < D2 < D3 全为正（中间状态不出现负常数），12 个系数都落在 1~4。 */
function sys3Build(a,b,c,s,t,u,sol){
  const k21=s*sol[1]+t*sol[2];          // D2 − D1（R2−R1 的常数）
  const k32=s*sol[1]+(u-t)*sol[2];      // D3 − D2（R3−R2 的常数）
  if(k21<=0||k32<=0) return null;       // 中间常数非正 → 丢弃
  const M=[[a,b,c],[a,b+s,c+t],[a,b+2*s,c+u]];
  const D=[a*sol[0]+b*sol[1]+c*sol[2],0,0];
  D[1]=D[0]+k21; D[2]=D[1]+k32;
  if(D[0]<=0||D[1]<=0||D[2]<=0) return null;
  return {kind:'sys',n:3,
          html:M.map(row=>'<span class="sys-line">'+sysLineText(row,sol)+'</span>').join(''),
          ans:sol.map(String),labels:['x','y','z']};
}
function qSys3(){
  const SD=[-3,-2,-1,1,2,3];
  for(let att=0;att<300;att++){
    const a=ri(1,4);
    const s=pick(SD), t=pick(SD), u=pick(SD);
    if(u===t||u===2*t) continue;                    // R3−R2 只剩 y / 两式成比例
    const bLo=Math.max(1,1-s,1-2*s), bHi=Math.min(4,4-s,4-2*s);
    if(bHi<bLo) continue;                           // b、b+s、b+2s 无法都落在 1..4
    const b=ri(bLo,bHi);
    const cLo=Math.max(1,1-t,1-u), cHi=Math.min(4,4-t,4-u);
    if(cHi<cLo) continue;
    const c=ri(cLo,cHi);
    const sol=[ri(0,5),ri(0,5),ri(0,5)];
    if(sol[0]===0&&sol[1]===0&&sol[2]===0) sol[ri(0,2)]=ri(1,5);   // 不出全 0 解
    const q=sys3Build(a,b,c,s,t,u,sol);
    if(q) return q;
  }
  const q=sys3Build(2,2,1,1,1,3,[3,4,2]);            // 兜底模板（同样满足 3 次规则）
  return q||sys3Build(2,2,1,1,1,3,[1,2,3]);
}

/* v4.0.4 初一：简单二元一次方程组
   —— 第一式只含 x（x = c / x + b = c / a·x = c），可直接解出 x；
   —— 第二式含 x、y，代入后求出 y。答案顺序固定 [x, y]。 */
function qSys1x(rh){
  const x=ri(-rh,rh);
  let y=ri(-rh,rh);
  if(y===0) y=ri(1,rh);
  let l1;
  const form=ri(0,2);
  if(form===0){
    l1='x = '+x;
  }else if(form===1){
    let b=ri(-9,9); if(b===0) b=3;
    l1='x'+(b>0?' + '+b:' − '+(-b))+' = '+(x+b);
  }else{
    const a=pick([2,3,4,5]);
    l1=a+'x = '+(a*x);
  }
  let a2=ri(-4,4), b2=ri(-4,4);
  if(a2<=0) a2=ri(1,4);              // v4.0.13：x 项系数必为正
  if(b2===0) b2=3;
  const l2=sysLineText([a2,b2],[x,y]);
  return {kind:'sys',html:'<span class="sys-line">'+l1+'</span><span class="sys-line">'+l2+'</span>',
          ans:[String(x),String(y)],labels:['x','y']};
}

/* ---------------- 出题：按段位范围 ---------------- */
function groupOf(p){
  // v4.0.3：小班/中班与幼儿园大班拆开（20 / 40 以内）
  if(p.t===0){
    if(p.s===0) return 0;              // 学前班 10 以内
    if(p.s<=2) return 1;               // 小班 / 中班 20 以内
    return 2;                          // 大班 40 以内
  }
  if(p.t===1) return p.s<=2?3:(p.s<=4?4:5);  // 3 一~三 / 4 四~五 / 5 六年级
  if(p.t===2) return 6+p.s;            // 6 初一 / 7 初二 / 8 初三
  if(p.t===3) return 9;                // 高中
  if(p.t===4) return 10;               // 开放大学
  return 11;                           // 研究生及以上（含院士、最强大脑）
}
/* v4.0.8：比大小全部移除；同一段位里越简单的题型权重越低 */
const GROUP_TYPES={
  0:['add10'],
  1:['add20'],
  2:['add40'],
  3:['addBig','mul11','mul12'],                         // 一~三年级
  4:['addBigND','mul11','mul12','mul22','eq1'],         // 四~五年级：保留一位数×一位数
  5:['addBigND','mul12','mul22','eq1'],                 // 六年级：删一位数×一位数
  6:['mul12','mul22','sys1x'],                          // 初一：简单二元一次
  7:['mul22','eq2s','sys2s'],                           // 初二
  8:['mul22w','eq2m','sys2m'],                          // 初三：不出两因数都 <30
  9:['mul22w50','mul33h','eq2m','sys2m'],               // 高中：不出两因数都 <50
  10:['mul33u','eq3','sys3'],                            // 大学：三位×三位 <500 / 一元三次 / 三元一次（v4.0.13 删一元二次）
  11:['mul33u','eq3','sys3']                            // 研究生及以上：同上
};
/* 权重：与 GROUP_TYPES 同序，值越大出现越多；简单题压到 1 */
const GROUP_W={
  0:[1],
  1:[1],
  2:[1],
  3:[1,1,4],           // 大数加减 / 一位×一位 / 一位×两位
  4:[1,1,3,4,2],
  5:[1,2,4,2],
  6:[1,3,3],
  7:[1,2,3],
  8:[1,2,3],
  9:[1,3,2,3],
  10:[1,1,1],          // v4.0.13：三类各 1/3
  11:[1,1,1]
};
function pickType(g){
  const ts=GROUP_TYPES[g]||GROUP_TYPES[0];
  const ws=GROUP_W[g]||ts.map(()=>1);
  let total=0;
  for(let i=0;i<ts.length;i++) total+=ws[i]||0;
  let r=Math.random()*total;
  for(let i=0;i<ts.length;i++){
    r-=ws[i]||0;
    if(r<0) return ts[i];
  }
  return ts[ts.length-1];
}
function genByType(t,g){
  switch(t){
    case 'add10': return qAdd10();
    case 'add20': return qAdd20();
    case 'add40': return qAdd40();
    case 'add100': return qAdd100();
    case 'addBig': return qAddBig(false);
    case 'addBigND': return qAddBig(true);
    case 'mul11': return qMul11();
    case 'mul12': return qMul12();
    case 'mul22': return qMul22();
    case 'mul22w': return qMul22Wide(30);
    case 'mul22w50': return qMul22Wide(50);
    case 'mul33h': return qMul33(199);
    case 'mul33u': return qMul33(499);
    case 'eq1': return qEq1();
    case 'eq3': return qEq3();
    case 'eq2s': return qEq2(2,12,[1,1,2]);
    case 'eq2m': return qEq2(3,15,[1,1,2,3]);   // v4.0.13：低段位一元二次答案 ≤15
    case 'eq2l': return qEq2(4,15,[1,2,3,4]);   // v4.0.13 起大学不再出一元二次（保留备用）
    case 'sys2s': return qSys(2,12,{xPos:true});            // v4.0.13：x 项系数必为正
    case 'sys2m': return qSys(2,15,{xPos:true});            // v4.0.13：答案 ≤15、x 项系数必为正
    case 'sys3': return qSys3();                            // v4.1.0：正好 3 次运算，系数 1~4，答案 0~5
    case 'sys1x': return qSys1x(8);
    default: return qAdd10();
  }
}
function genQuestion(cups){
  const g=groupOf(posOf(cups));
  const q=genByType(pickType(g),g);
  q.group=g;
  return q;
}

/* ---------------- 音效 ---------------- */
function sfxWin(){
  if(!AudioSys.ensure()) return;
  [0,4,7,12,16].forEach((n,i)=>AudioSys.sampleSfx(5+n,0.5,null,i*0.12));
  AudioSys.sampleSfx(19,0.5,null,0.62);
}
function sfxLose(){
  if(!AudioSys.ensure()) return;
  [0,-3,-7,-12].forEach((n,i)=>AudioSys.sampleSfx(-2+n,0.5,null,i*0.17));
}
function sfxCount(){
  if(!AudioSys.ensure()) return;
  // v4.0.3：一方快出局的倒计时报警声减弱一半（0.34 → 0.17）
  AudioSys.sampleSfx(6,0.17);
}

/* ---------------- 状态 ---------------- */
const S={
  active:false,busy:false,legend:false,
  startMs:0,elapsed:0,lastEl:0,vt:0,
  limit:120,phaseEnd:0,round:0,
  myScore:0,foeScore:0,foe:null,foeName:'',
  q:null,qStart:0,wrong:0,locked:false,
  inputs:[],sel:0,kbKind:'',
  leadMe:0,leadFoe:0,koTick:-1,koNeed:2000,
  players:null,tid:null,tms:[],legendStand:false,matchMode:null
};
/* v4.1.0：三元一次未解出时敌方放缓 45%；一元三次放缓 15%；二元一次放缓 20% */
const TRI_SLOW=0.45;
const EQ3_SLOW=0.15;
const SYS2_SLOW=0.2;
function triSlow(){
  const q=S.q;
  return !!(S.active&&q&&q.kind==='sys'&&q.n===3&&!S.locked);
}
function eq3Slow(){
  const q=S.q;
  return !!(S.active&&q&&q.cubic&&!S.locked);
}
/* 二元一次方程组（含初一只含 x 的那类）：kind='sys' 且两个答案 */
function sys2Slow(){
  const q=S.q;
  return !!(S.active&&q&&q.kind==='sys'&&q.ans&&q.ans.length===2&&!S.locked);
}
/* 该帧敌方推进倍率：1 / 0.55（三元） / 0.8（二元） / 0.85（三次） */
function slowFactor(){
  if(triSlow()) return 1-TRI_SLOW;
  if(sys2Slow()) return 1-SYS2_SLOW;
  if(eq3Slow()) return 1-EQ3_SLOW;
  return 1;
}
const EN_NAMES=['Kevin','Lucas','Ethan','Alice','Grace','Ryan','Jason','Emily','Daniel','Sophie','Marcus','Nina','Oscar','Leo','Tina','Victor','Wendy','Zack','Ivy','Henry','Bella','Chris','Diana','Felix','Ivan','Julia'];
function aiName(){
  if(Math.random()<0.5) return '用户'+ri(1000,9999)+'****';
  return pick(EN_NAMES);
}
function newFoe(cups,kScale){
  const k=kOf(cups)*(kScale||1);
  const m=clamp(gauss(),-5,5);
  let g=k*(1+0.15*m);
  if(!(g>0.002)) g=Math.max(0.002,k*0.05);
  return {name:aiName(),k:k,g:g,nextT:nextGap(g),score:0,alive:true,me:false};
}
function nextGap(g){
  const n=clamp(gauss(),-5,5);
  let den=g*(1+0.2*n);
  if(!(den>0)) den=g*0.02;
  return clamp(1/den,0.4,180);
}
/* v4.0.8：每题 1600 −(用时秒 + 4×错误次数)×40，下限 800 */
function qGain(sec,wrong){
  const t=Math.max(0,Number(sec)||0);
  const w=Math.max(0,Number(wrong)||0);
  return Math.max(800,Math.min(1600,Math.round(1600-(t+4*w)*40)));
}
function foeAnswer(sec){
  return qGain(sec,0);
}

/* ---------------- 界面：大厅 ---------------- */
function renderLobby(){
  const d=loadData();
  const p=posOf(d.cups);
  const icon=$('rlIcon');
  if(icon) icon.src=tierIcon(p.t);
  const rb=$('rlRibbon'); if(rb) rb.textContent=TIERS[p.t].subs[p.s];
  const tn=$('rlTierName'); if(tn) tn.textContent=TIERS[p.t].name;
  const sn=$('rlSubName'); if(sn) sn.textContent=TIERS[p.t].subs[p.s];
  const next=p.next===null?p.start:p.next;
  const pct=(p.next===null)?1:clamp((d.cups-p.start)/Math.max(1,next-p.start),0,1);
  const fill=$('rlCupFill'); if(fill) fill.style.width=(pct*100).toFixed(2)+'%';
  const ct=$('rlCupText'); if(ct) ct.textContent=d.cups+' / '+(p.next===null?(p.start+'+'):next);
  /* v4.2.0：两个模式入口对所有段位开放 */
  const locked=seasonLocked();
  [['rlFightBtn','1v1 对战'],['rlTourneyBtn','淘 汰 赛']].forEach(([id,label])=>{
    const b=$(id);
    if(b){ b.disabled=locked; b.textContent=locked?'赛季更新中':label; }
  });
  const sl=$('rlSeasonLine');
  if(sl) sl.textContent='离赛季结束还有 '+fmtRemain(seasonRemainMs());
  renderEntry();
}
function fmtRemain(ms){
  if(ms<=0) return '0 分钟';
  const m=Math.floor(ms/60000), h=Math.floor(m/60), dd=Math.floor(h/24);
  if(dd>0) return dd+' 天 '+(h%24)+' 小时';
  if(h>0) return h+' 小时 '+(m%60)+' 分';
  return Math.max(1,m)+' 分钟';
}
function renderEntry(){
  const d=loadData();
  const p=posOf(d.cups);
  const ic=$('reIcon'); if(ic) ic.src=tierIcon(p.t);
  const sub=$('reSub');
  if(sub) sub.textContent=TIERS[p.t].name+' · '+TIERS[p.t].subs[p.s]+' · '+d.cups+' 奖杯';
}

/* ---------------- 界面：对局 HUD ---------------- */
function renderHud(){
  V430.updateRankedStrip(typeof S!=='undefined'?S:null);
  const clock=$('rkClock');
  const left=(S.legend? (S.phaseEnd-S.elapsed) : (S.limit-S.elapsed));
  const secs=Math.max(0,Math.ceil(left));
  if(clock){
    clock.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
    clock.classList.toggle('hurry',secs<=10);
  }
  const meP=$('rkMePts'), foeP=$('rkFoePts');
  if(meP) meP.textContent=Math.round(S.myScore);
  if(foeP) foeP.textContent=Math.round(S.foeScore);
  const lead=S.myScore-S.foeScore;
  const node=clamp(50+lead/40,0,100);
  const blue=$('rkTugBlue'), dot=$('rkTugNode');
  if(blue) blue.style.width=node.toFixed(2)+'%';
  if(dot) dot.style.left=node.toFixed(2)+'%';
  if(S.legend){
    const r=$('rkRank');
    if(r) r.textContent='排名：'+legendMyRank()+'/'+S.players.filter(p=>p.alive).length;
  }
}
function legendMyRank(){
  const alive=S.players.filter(p=>p.alive);
  const sorted=alive.slice().sort((a,b)=>b.score-a.score);
  const i=sorted.findIndex(p=>p.me);
  return i<0?alive.length:(i+1);
}

/* ---------------- 答题 ---------------- */
function renderProblem(){
  const q=S.q;
  if(!problemText||!q) return;
  // 与一般模式完全一致的类名：方程组走 .sys-problem（多行等宽），其余走 .problem
  problemText.className=(q.kind==='sys')?'problem sys-problem':'problem';
  problemText.innerHTML=q.html;
  problemText.style.color='#ffeb3b';
  fitProblemLine(problemText,12,q.kind==='sys'||q.kind==='eq');
}
function clearRkBoxes(){   // v4.0.8：清掉排位答题框，避免遗留到一般模式
  const w=$('rkBoxes');
  if(w){ w.innerHTML=''; w.style.display='none'; }
}
function renderBoxes(){
  const wrap=$('rkBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  const q=S.q;
  if(!q){ wrap.style.display='none'; return; }
  wrap.style.display='flex';
  q.ans.forEach((_,i)=>{
    const cell=document.createElement('div');
    cell.className='rk-cell';
    const b=document.createElement('div');
    b.className='eq-box'+(i===S.sel?' sel':'');
    b.textContent=S.inputs[i]||'';
    b.addEventListener('click',()=>{
      if(!S.active||S.locked) return;
      S.sel=i; renderBoxes();
    });
    cell.appendChild(b);
    if(q.labels&&q.labels[i]){
      const l=document.createElement('div');
      l.className='rk-lab'; l.textContent=q.labels[i];
      cell.appendChild(l);
    }
    wrap.appendChild(cell);
  });
}
function renderKeyboard(kind){
  if(S.kbKind===kind) return;
  S.kbKind=kind;
  const kb=$('keyboard');
  if(!kb) return;
  kb.innerHTML='';
  {
    kb.className='keyboard keyboard-eq';
    // 4 列布局：1 2 3 − / 4 5 6 删除 / 7 8 9 提交 / 0
    const layout=[{t:'1'},{t:'2'},{t:'3'},{t:'−',c:'key-neg'},
                  {t:'4'},{t:'5'},{t:'6'},{t:'删除',c:'key-del'},
                  {t:'7'},{t:'8'},{t:'9'},{t:'提交',c:'key-submit'},
                  {t:'0'}];
    layout.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+(k.c||'');
      b.textContent=k.t;
      b.addEventListener('click',()=>onNumKey(k.t));
      kb.appendChild(b);
    });
  }
}
function onNumKey(k){
  if(!S.active||S.locked||!S.q) return;
  const i=S.sel;
  if(k==='删除'){ S.inputs[i]=(S.inputs[i]||'').slice(0,-1); }
  else if(k==='提交'){ submit(); return; }
  else if(k==='−'){
    const v=S.inputs[i]||'';
    S.inputs[i]= v.charAt(0)==='-'?v.slice(1):'-'+v;
  }else{
    const v=S.inputs[i]||'';
    if(v.replace('-','').length>=7) return;
    S.inputs[i]=v+k;
  }
  renderBoxes();
}
function submit(){
  if(!S.active||S.locked||!S.q) return;
  if(S.q.ans.some((_,i)=>!(S.inputs[i]||'').length)) return;
  grade();
}
function grade(){
  const q=S.q;
  if(!q) return;
  const t=(Date.now()-S.qStart)/1000;
  let ok=false;
  if(q.kind==='num'){
    const v=parseInt(S.inputs[0],10);
    ok=(v===parseInt(q.ans[0],10));
  }else if(q.kind==='eq'){
    const a=q.ans.map(Number).sort((x,y)=>x-y);
    const b=S.inputs.map(v=>parseInt(v,10)).sort((x,y)=>x-y);
    ok=a.length===b.length&&a.every((v,i)=>v===b[i]);
  }else if(q.kind==='sys'){
    ok=q.ans.every((v,i)=>parseInt(S.inputs[i],10)===parseInt(v,10));
  }
  if(ok){
    S.locked=true;
    const gain=qGain(t,S.wrong);
    S.myScore+=gain;
    countQuestion();   // v4.4.0：排位赛同样累计礼盒进度
    V430.onRankCorrect({gain:gain,elapsed:t});
    AudioSys.sfx('star');
    gainPop(gain);
    problemText.style.color='#4caf50';
    setTimeout(()=>{
      if(!S.active) return;
      S.locked=false;
      askNext();
    },260);
    renderHud();
  }else{
    S.wrong++;
    V430.onRankWrong();
    AudioSys.sfx('knife');
    problemText.style.color='#f44336';
    setTimeout(()=>{ if(S.active) problemText.style.color='#ffeb3b'; },320);
    S.inputs=S.inputs.map(()=>'');
    S.sel=0;
    renderBoxes();
  }
}
function gainPop(v){
  /* v4.1.4：传奇模式隐藏拔河条，#rkMePts 的 rect 为 0 → 飘字从屏幕左上角冒出。
     改为从猫咪头顶冒出；普通模式仍从我方分数处冒出。 */
  const meP=S.legend?$('catBuddy'):$('rkMePts');
  if(!meP) return;
  const r=meP.getBoundingClientRect();
  const el=document.createElement('div');
  el.className='rk-gain';
  el.textContent='+'+v;
  el.style.left=(r.left+r.width/2)+'px';
  el.style.top=(r.top-6)+'px';
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),950);
}
function askNext(){
  const d=loadData();
  S.q=genQuestion(d.cups);
  S.qStart=Date.now();
  S.wrong=0;
  S.inputs=S.q.ans.map(()=>'');
  S.sel=0;
  renderProblem();
  renderBoxes();
  renderKeyboard('num');
  fitProblemLine(problemText,12,S.q.kind==='sys'||S.q.kind==='eq');
}

/* ---------------- 匹配流程 ---------------- */
function clearTimers(){
  S.tms.forEach(t=>clearTimeout(t));
  S.tms=[];
}
function mmShow(text,cls){
  const ov=$('mmOverlay'), tx=$('mmText');
  if(!ov||!tx) return;
  ov.classList.add('show');
  tx.className='mm-text '+(cls||'');
  tx.textContent=text;
  // 触发重排以重播动画
  void tx.offsetWidth;
  tx.classList.add('pop');
}
function startMatch(mode){
  if(S.busy||S.active) return;
  S.matchMode=(mode==='legend')?'legend':'duel';   // v4.2.0：模式由大厅按钮决定，不再看段位
  const d=loadData();
  if(seasonLocked()){
    showMilestone('赛季更新前 5 分钟暂停匹配');
    return;
  }
  S.busy=true;
  AudioSys.ensure();
  AudioSys.sfx('click');
  const lobby=$('rankedScreen');
  if(lobby) lobby.style.display='none';
  const res=$('rankedResultScreen');
  if(res) res.style.display='none';
  clearTimers();
  const seq=[
    [0,'正在连接……','small'],
    [2000,'正在寻找对手……','small'],
    [4000,'3',''],
    [4800,'2',''],
    [5600,'1',''],
    [6400,'开战','go']
  ];
  seq.forEach(item=>{
    S.tms.push(setTimeout(()=>mmShow(item[1],item[2]),item[0]));
  });
  /* v4.2.0：淘汰赛匹配时节目效果——「正在寻找对手」阶段每 0.2 秒 +1，直到 10/10 */
  const mf=$('mmFound');
  if(mf) mf.classList.remove('show');
  if(S.matchMode==='legend'){
    for(let i=1;i<=10;i++){
      S.tms.push(setTimeout(()=>{
        const f=$('mmFound');
        if(f){ f.textContent='已找到玩家'+i+'/10'; f.classList.add('show'); }
      },2000+(i-1)*200));
    }
    S.tms.push(setTimeout(()=>{ const f=$('mmFound'); if(f) f.classList.remove('show'); },4000));
  }
  S.tms.push(setTimeout(()=>{
    const ov=$('mmOverlay');
    if(ov) ov.classList.remove('show');
    beginBattle();
  },7200));
}
function beginBattle(){
  S.busy=false;
  S.active=true;
  /* v4.2.0：进入哪种玩法只看大厅所选模式；__dev 直调未指定模式时沿用旧段位行为 */
  S.legend=S.matchMode?S.matchMode==='legend':posOf(loadData().cups).t===7;
  S.myScore=0; S.foeScore=0; S.wrong=0; S.locked=false;
  S.leadMe=0; S.leadFoe=0; S.koTick=-1; S.kbKind='';
  S.elapsed=0; S.lastEl=0; S.round=0; S.vt=0;
  const cups=loadData().cups;
  S.koNeed=killLeadOf(cups);
  S.limit=S.legend?220:(posOf(cups).t>=3?180:120);
  S.phaseEnd=60;

  // 画面切换
  document.querySelectorAll('.screen').forEach(el=>{ if(el!==gameScreen) el.style.display='none'; });
  gameScreen.className='screen game-screen ranked'+(S.legend?' legend':'');
  gameScreen.style.display='flex';
  const hud=$('rankedHud'); if(hud) hud.style.display='flex';
  // v4.0.8：清掉一般模式遗留的答题框 / 输入条，否则会叠在排位题下方
  clearRkBoxes();
  ['eqBoxes','sysBoxes'].forEach(id=>{ const el=$(id); if(el){ el.innerHTML=''; el.style.display='none'; } });
  if(inputDisplay) inputDisplay.style.display='none';

  const meName=(settings&&settings.username)?settings.username:'玩家';
  const foe=$('rkFoeName'); 
  if(S.legend){
    S.foeName='';
    const n=$('rkMeName'); if(n) n.textContent=meName;
    if(foe) foe.textContent='';
    S.players=[];
    const me={name:meName,score:0,me:true,alive:true,nextT:1e9};
    S.players.push(me);
    for(let i=0;i<9;i++){
      const f=newFoe(cups,0.9+Math.random()*0.28);
      f.nextT=nextGap(f.g);
      S.players.push(f);
    }
    S.foeScore=0;
  }else{
    S.foe=newFoe(cups);
    S.foeName=S.foe.name;
    const n=$('rkFoeName'); if(n) n.textContent=S.foeName;
    const mn=$('rkMeName'); if(mn) mn.textContent=meName;
  }
  // 重置拔河条与头像
  const blue=$('rkTugBlue'); if(blue) blue.style.width='50%';
  const dot=$('rkTugNode'); if(dot) dot.style.left='50%';
  ['rkMeAva','rkFoeAva'].forEach(id=>{ const el=$(id); if(el) el.classList.remove('blink'); });
  ['rkMeKo','rkFoeKo'].forEach(id=>{ const el=$(id); if(el) el.style.display='none'; });

  // 停掉一般模式的循环
  gameActive=false;
  answerLocked=false;
  if(lifeInterval){ clearInterval(lifeInterval); lifeInterval=null; }
  resetPauseAll();

  AudioSys.music('calc');
  renderHud();
  askNext();
  showCatBubble(S.legend?'加油！拿第一！':'加油！干掉他！');
  clearTimeout(catBubbleTimer);
  catBubbleTimer=setTimeout(()=>{
    if(catBubble) catBubble.classList.remove('show');
    /* v4.1.4：这句消失 15 秒后，传奇模式开始常驻播报实时名次，直到本局结束 */
    if(S.legend){
      const t=setTimeout(()=>{ S.legendStand=true; updateLegendStand(); },15000);
      S.tms.push(t);
    }
  },4200);

  S.startMs=Date.now();
  V430.startRanked();
  // 中途退出待结算标记：每 2s 落一次盘，App 被杀也能在下次启动时补判负
  markPending(true);
  if(S.tid) clearInterval(S.tid);
  S.tid=setInterval(tick,100);
}

/* ---------------- 主循环 ---------------- */
function tick(){
  if(!S.active) return;
  const el=(Date.now()-S.startMs)/1000;
  const dt=Math.min(0.5,Math.max(0,el-S.lastEl));
  S.lastEl=el;
  S.elapsed=el;
  // v4.0.11：敌方走独立虚拟时间轴，三元/二元/三次未解出时按 0.4 / 0.8 / 0.85 倍推进
  S.vt+=dt*slowFactor();
  if(S.legend) tickLegend(el,dt);
  else tickDuel(el,dt);
  renderHud();
  if(S.legendStand) updateLegendStand();
  if(el-(S._pendT||0)>2){ S._pendT=el; markPending(false); }
}
function tickDuel(el,dt){
  const f=S.foe;
  if(f){
    let guard=0;
    while(f.nextT<=S.vt&&guard++<50&&S.active){
      const sec=f.nextT-(f._prev||0);
      f.score+=qGain(sec,0);
      f._prev=f.nextT;
      f.nextT+=nextGap(f.g);
    }
    S.foeScore=f.score;
  }
  const lead=S.myScore-S.foeScore;
  const need=S.koNeed||2000;
  if(lead>=need){ S.leadMe+=dt; S.leadFoe=0; }
  else if(lead<=-need){ S.leadFoe+=dt; S.leadMe=0; }
  else { S.leadMe=0; S.leadFoe=0; }
  koVisual(S.leadMe,S.leadFoe);
  if(S.leadMe>=10){ finish('ko-win'); return; }
  if(S.leadFoe>=10){ finish('ko-lose'); return; }
  if(el>=S.limit){
    if(S.myScore>S.foeScore) finish('score-win');
    else if(S.myScore<S.foeScore) finish('score-lose');
    else finish('draw');
  }
}
function koVisual(me,foe){
  const meAva=$('rkMeAva'), foeAva=$('rkFoeAva');
  const meKo=$('rkMeKo'), foeKo=$('rkFoeKo');
  const set=(ava,ko,sec)=>{
    if(!ava||!ko) return;
    if(sec>=5){
      ava.classList.add('blink');
      ko.style.display='block';
      const n=Math.max(1,5-Math.floor(sec-5));
      ko.textContent=String(n);
      if(n!==S.koTick){ S.koTick=n; if(n>0) sfxCount(); }
    }else{
      ava.classList.remove('blink');
      ko.style.display='none';
      S.koTick=-1;
    }
  };
  set(foeAva,foeKo,me);      // 我方领先 → 敌方头像闪烁
  set(meAva,meKo,foe);
}
function tickLegend(el,dt){
  // 每个 AI 按自己的节奏得分
  let guard=0;
  S.players.forEach(p=>{
    if(p.me||!p.alive) return;
    while(p.nextT<=S.vt&&guard++<60){
      const sec=p.nextT-(p._prev||0);
      p.score+=qGain(sec,0);
      p._prev=p.nextT;
      p.nextT+=nextGap(p.g);
    }
  });
  const me=S.players[0];
  me.score=S.myScore;
  S.foeScore=0;
  // 淘汰节点
  const ROUNDS=[60,80,100,120,140,160,180,200];
  while(S.round<ROUNDS.length&&el>=ROUNDS[S.round]){
    S.round++;
    const alive=S.players.filter(p=>p.alive);
    if(alive.length<=1) break;
    let low=alive[0];
    alive.forEach(p=>{ if(p.score<low.score) low=p; });
    low.alive=false;
    if(low.me){ finish('legend',{rank:alive.length}); return; }
    showMilestone('第 '+alive.length+' 名 · '+low.name+' 被淘汰');
    AudioSys.sfx('bomb');
    S.phaseEnd=ROUNDS[S.round]!==undefined?ROUNDS[S.round]:220;
  }
  S.phaseEnd=(S.round<ROUNDS.length)?ROUNDS[S.round]:220;
  if(el>=220){
    const alive=S.players.filter(p=>p.alive).sort((a,b)=>b.score-a.score);
    const myIdx=alive.findIndex(p=>p.me);
    finish('legend',{rank:myIdx<0?alive.length:(myIdx===0?1:2)});
  }
}

/* ---------------- v4.1.4：传奇模式常驻名次播报 ----------------
   开局台词消失 15 秒后启动：每帧刷新一次文字，实时跟随双方分数，
   一直显示到本局结束（finish 里移除 show 并清掉定时器）。 */
function updateLegendStand(){
  if(!S.legendStand||!S.active||!S.legend||!catBubble||!S.players) return;
  const me=S.players[0];
  if(!me) return;
  me.score=S.myScore;
  const ranked=S.players.filter(p=>p.alive).sort((a,b)=>b.score-a.score);
  const idx=ranked.indexOf(me);
  if(idx<0) return;                       // 已被淘汰（finish 会收尾）
  let text;
  if(idx===0){
    const second=ranked[1];
    text='你现在是第一！已与第二拉开'+Math.max(0,Math.round(me.score-(second?second.score:0)))+'分！';
  }else{
    /* v4.1.5：报分差而非对方绝对分数——玩家不知道自己几分，光报对方分数没有意义 */
    text='你前面一位玩家比你高'+Math.max(0,Math.round(ranked[idx-1].score-me.score))+'分，加油超过他！';
  }
  if(catBubble.textContent!==text) catBubble.textContent=text;
  if(!catBubble.classList.contains('show')) catBubble.className='cat-bubble show';
  // 不走 showCatBubble：常驻、不重播语音、不自动消失
}

/* ---------------- 中途退出 ---------------- */
function markPending(force){
  const d=loadData();
  const p={foe:Math.round(S.foeScore||0),my:Math.round(S.myScore||0),legend:!!S.legend,t:Date.now()};
  if(!force&&d.pending&&d.pending.foe===p.foe&&d.pending.my===p.my&&d.pending.legend===p.legend) return;
  d.pending=p;
  saveData();
}
/* ---------------- v4.1.0 段位保护 ----------------
   设置项「段位保护」开启时：奖杯一旦越过 200 / 800 / 1250 / 1700 这四个临界点，
   就锁在该点之上，输多少都不会掉回下一段；四点以上（研究生 / 院士 / 最强大脑）
   没有保护，可以从 2500 掉回 1700，但不会掉破 1700。关闭后完全按输赢结算。 */
const PROTECT_CUPS=[200,800,1250,1700];
function protectOn(){
  try{ return !(typeof settings!=='undefined'&&settings&&settings.rankProtect===false); }catch(e){ return true; }
}
function protectFloor(cups){
  if(!protectOn()) return 0;
  const c=Math.max(0,Math.round(Number(cups)||0));
  let f=0;
  for(let i=0;i<PROTECT_CUPS.length;i++) if(c>=PROTECT_CUPS[i]) f=PROTECT_CUPS[i];
  return f;
}
/* 结算用：把 after 托到保护底线，并回写真实 delta */
function protectSettle(before,after){
  const f=protectFloor(before);
  return (f&&after<f)?f:after;
}
/* 设置面板开关的绑定：可重复调用，内部用 __protBound 去重。
   注意设置面板的 DOM 在本脚本之后才被解析，init() 里首次调用时拿不到元素，
   所以必须再挂一次 DOMContentLoaded（否则勾选框只改自己的 checked，设置项不生效）。 */
function bindProtectSwitch(){
  const rp=$('setRankProtect');
  if(!rp||rp.__protBound) return;
  rp.__protBound=true;
  rp.checked=protectOn();
  const syncProt=()=>{ const v=$('setRankProtectVal'); if(v) v.textContent=protectOn()?'开':'关'; };
  rp.addEventListener('change',()=>{
    try{ settings.rankProtect=!!rp.checked; saveSettings(); }catch(e){}
    syncProt();
    if($('rankedScreen')&&$('rankedScreen').style.display==='flex') renderLobby();
  });
  syncProt();
}

/* 上次进程被强杀 / 直接关闭 → 启动时补判负（不掉结算界面，只扣杯并提示） */
let ABANDON=null;
function settleAbandoned(){
  const d=loadData();
  if(!d.pending) return null;
  const pd=d.pending;
  d.pending=null;
  const before=d.cups, pBefore=posOf(before);
  let delta;
  if(pd.legend){
    delta=legendDelta(before,10);
  }else{
    const foeLead=(pd.foe||0)-(pd.my||0);
    const foeGain=winTrophy(foeLead,killLeadOf(before));
    delta=duelScale(-Math.round(foeGain*(LOSS_K[pBefore.t]!==undefined?LOSS_K[pBefore.t]:0)),pBefore.t);
  }
  let after=Math.max(0,before+delta);
  after=protectSettle(before,after);          // v4.1.0：段位保护托底
  if(after!==Math.max(0,before+delta)) delta=after-before;
  d.cups=after;
  const pAfter=posOf(after);
  d.maxCups=Math.max(d.maxCups,after);
  d.maxIdx=Math.max(d.maxIdx,pAfter.idx);
  if(pAfter.t>pBefore.t&&!d.ever[pAfter.t]) d.ever[pAfter.t]=true;
  saveData();
  ABANDON=delta;
  return delta;
}
function quitBattle(){
  if(!S.active) return;
  AudioSys.sfx('click');
  finish('quit-lose');
}

/* ---------------- 结算 ---------------- */
/* 速胜奖杯：60 − 用时秒 ÷ 10（先除后减），四舍五入，至少 1
   10s→+59、20s→+58、60s→+54、180s→+42（与拼分上限 42 齐平，速胜永远不比拼分少） */
function koTrophy(sec){
  const t=Math.max(0,Number(sec||0));
  return Math.max(1,Math.round(60-t/10));
}
/* v4.0.7：高中起 KO 点 3000 分；时间到拼分赢，领先 2000~3000 一律 +42 */
function killLeadOf(cups){
  return posOf(cups).t>=3?3000:2000;
}
function winTrophy(lead,need){
  if(need>=3000&&lead>=2000) return 42;
  return clamp(Math.round(42-(2000-lead)/100),1,42);
}
function finish(kind,opt){
  if(!S.active) return;
  S.active=false;
  if(S.tid){ clearInterval(S.tid); S.tid=null; }
  clearTimers();
  S.legendStand=false;                       // v4.1.4：名次播报随本局结束消失
  if(catBubble) catBubble.classList.remove('show');
  AudioSys.music('');
  if(problemText) problemText.style.color='#ffeb3b';
  if(!S.legend&&S.foe) S.foeScore=S.foe.score;   // 结算前同步一次，避免最后一帧不同步
  const d=loadData();
  const before=d.cups;
  const pBefore=posOf(before);
  const k=posOf(before).t;
  let win=false,title='',cls='',delta=0,rank=null,foeScore=null,byKO=false;

  if(kind==='legend'){
    rank=opt.rank;
    win=(rank===1);
    delta=legendDelta(before,rank);
    title=win?'冠军！':(delta>0?'胜利！':'失败');
    cls=(win||delta>0)?'win':'lose';
    foeScore=null;
  }else if(kind==='ko-win'){
    win=true; byKO=true;
    title='胜利！'; cls='win';
    delta=duelScale(koTrophy(S.elapsed),k);   // v4.2.0：最强大脑 1v1 ×2/3
    foeScore=S.foeScore;      // 速胜也要显示敌方得分（结算五项齐全）
  }else if(kind==='ko-lose'){
    win=false; byKO=true;
    title='失败'; cls='lose';
    const foeGain=koTrophy(S.elapsed);
    delta=duelScale(-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0)),k);
    foeScore=S.foeScore;
  }else if(kind==='score-win'){
    win=true;
    title='胜利！'; cls='win';
    const lead=S.myScore-S.foeScore;
    delta=duelScale(winTrophy(lead,killLeadOf(before)),k);
    foeScore=S.foeScore;
  }else if(kind==='score-lose'){
    win=false;
    title='失败'; cls='lose';
    const foeLead=S.foeScore-S.myScore;
    const foeGain=winTrophy(foeLead,killLeadOf(before));
    delta=duelScale(-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0)),k);
    foeScore=S.foeScore;
  }else if(kind==='quit-lose'){
    win=false;
    title='中途退出 · 判负'; cls='lose';
    if(S.legend){
      const alive=S.players?S.players.filter(p=>p.alive).length:10;
      rank=alive;                     // 中途退出＝当前存活人数末位
      delta=legendDelta(before,rank);
      foeScore=null;
    }else{
      foeScore=S.foeScore;
      const foeLead=S.foeScore-S.myScore;
      const foeGain=winTrophy(foeLead,killLeadOf(before));
      delta=duelScale(-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0)),k);
    }
  }else{
    title='平局'; cls='draw'; delta=0; foeScore=S.foeScore;
  }
  d.pending=null;                     // 正常结算 → 清除待结算标记

  const rawAfter=Math.max(0,before+delta);
  const after=protectSettle(before,rawAfter);     // v4.1.0：段位保护托底
  const locked=(after!==rawAfter);
  if(locked) delta=after-before;                  // 结算显示与实际变动一致
  d.cups=after;
  const pAfter=posOf(after);
  d.maxCups=Math.max(d.maxCups,after);
  d.maxIdx=Math.max(d.maxIdx,pAfter.idx);
  const newTier=(pAfter.t>pBefore.t&&!d.ever[pAfter.t])?pAfter.t:null;
  if(newTier!==null) d.ever[newTier]=true;
  const coins=grantSubCoins(d);
  saveData();
  renderEntry();

  // 停掉对局界面元素
  gameScreen.className='screen game-screen';
  gameScreen.style.display='none';
  const hud=$('rankedHud'); if(hud) hud.style.display='none';
  clearRkBoxes();

  const res={
    title:title,cls:cls,win:win,
    myScore:Math.round(S.myScore),foeScore:foeScore===null?null:Math.round(foeScore),
    delta:delta,rank:rank,before:before,after:after,
    pos:pAfter,coins:coins,newTier:newTier,prot:locked
  };
  showResult(res);
}
function grantSubCoins(d){
  const p=posOf(d.cups);
  let top=-1;
  d.subSeen.forEach(i=>{ if(i>top) top=i; });
  let got=0, gotK=0, names=[];
  for(let i=top+1;i<=p.idx;i++){
    if(d.subSeen.indexOf(i)<0){
      d.subSeen.push(i);
      const c=SUB_FLAT[i]||0;
      const ip=posFromIdx(i);
      /* v4.5.0：开放大学（1700 杯）及以上的每个小段位，首次达成奖励钥匙 +1
         —— 一次性发放，赛季重置不清空 subSeen，不会重复发放 */
      if(ip.t>=4){
        try{ const v7=loadV7(); v7.keys+=1; saveV7(v7); }catch(e){}
        gotK+=1;
        renderCoins();
      }
      if(c>0){
        addCoins(c);
        got+=c;
        names.push(TIERS[ip.t].subs[ip.s]+' +'+c);
        renderCoins();
      }
    }
  }
  if(got>0||gotK>0){
    let msg='首次达到新段位';
    if(got>0) msg+=' · 金币 +'+got;
    if(gotK>0) msg+=' · 钥匙 +'+gotK;   // v4.5.0：提示文案带上钥匙奖励
    setTimeout(()=>showMilestone(msg),700);
  }
  return got;
}
/* v4.5.0 老玩家补发：按当前奖杯所在小段位，一次性把开放大学（1700 杯 / idx≥16）
   起所有已达小段位各补 1 把钥匙。只补一次（rkKeyDone 标记），赛季不刷新。 */
function backfillRankKeys(){
  const d=DATA||loadData();
  if(d.rkKeyDone) return 0;
  const p=posOf(d.cups);
  let n=0;
  for(let i=SUB_BASE[4];i<=p.idx;i++) n++;
  if(n>0){
    try{ const v7=loadV7(); v7.keys+=n; saveV7(v7); }catch(e){}
    renderCoins();
    setTimeout(()=>{ try{ showMilestone('段位钥匙补发 · 钥匙 +'+n); }catch(e){} },900);
  }
  d.rkKeyDone=true;
  saveData();
  return n;
}
function showResult(res){
  V430.onRankResult(res);
  const rs=$('rankedResultScreen');
  if(!rs) return;
  rs.style.display='flex';
  const t=$('rrTitle');
  if(t){ t.textContent=res.title; t.className='rr-title '+(res.cls||''); }
  const rankRow=$('rrRankRow');
  if(rankRow){
    rankRow.style.display=res.rank?'block':'none';
    rankRow.textContent=res.rank?('排名：'+res.rank+'/10'):'';
  }
  const myRow=$('rrMyRow');
  if(myRow) myRow.textContent='我方得分：'+res.myScore;
  const foeRow=$('rrFoeRow');
  if(foeRow){
    foeRow.style.display=(res.foeScore===null)?'none':'block';
    foeRow.textContent=(res.foeScore===null)?'':'敌方得分：'+res.foeScore;
  }
  const cupRow=$('rrCupRow');
  if(cupRow){
    cupRow.innerHTML='🏆 '+(res.delta>0?'+':'')+res.delta+
      (res.prot?'<span class="rr-prot">段位保护 · 已锁定</span>':'');
    cupRow.className='rr-item rr-cup '+(res.delta>0?'up':(res.delta<0?'down':'flat'));
  }
  const tierImg=$('rrTierIcon');
  if(tierImg) tierImg.src=tierIcon(res.pos.t);
  const num=$('rrNum');
  const isMax=(res.pos.next===null);
  const next=isMax?res.pos.start:res.pos.next;
  if(num) num.textContent=res.after+'/'+(isMax?(res.pos.start+'+'):next);
  const fill=$('rrFill');
  if(fill){
    const pct=isMax?1:clamp((res.after-res.pos.start)/Math.max(1,next-res.pos.start),0,1);
    fill.style.width='0%';
    fill._rkPct=pct;
  }
  // 五项渐次出现
  const items=[t,rankRow,myRow,foeRow,cupRow,$('rrProgRow')].filter(Boolean);
  items.forEach(el=>el.classList.remove('show'));
  const ordered=res.rank?[t,rankRow,myRow,cupRow,$('rrProgRow')]:[t,myRow,foeRow,cupRow,$('rrProgRow')];
  ordered.filter(Boolean).forEach((el,i)=>{
    setTimeout(()=>{
      el.classList.add('show');
      if(el===$('rrProgRow')&&fill){
        setTimeout(()=>{ fill.style.width=((fill._rkPct||0)*100).toFixed(2)+'%'; },40);
      }
    },i*500);
  });
  const total=ordered.filter(Boolean).length;
  setTimeout(()=>{
    if(res.win) sfxWin(); else if(res.cls==='draw') AudioSys.sfx('click'); else sfxLose();
  },60);
  if(res.newTier!==null&&res.newTier!==undefined){
    setTimeout(()=>tierUpAnim(res.newTier,res),total*500+600);
  }
}
/* ---------------- 大段位升级动画 ---------------- */
function tierUpAnim(tier,res){
  const ov=$('tierUpOverlay'), icon=$('tierUpIcon'), flash=$('tierUpFlash'), text=$('tierUpText');
  if(!ov||!icon) return;
  const rs=$('rankedResultScreen');
  if(rs) rs.style.display='none';
  icon.className='tierup-icon';
  text.className='tierup-text';
  text.textContent='';
  ov.classList.add('show');
  setTimeout(()=>{
    icon.src=tierIcon(tier);
    icon.classList.add('slam');
    if(flash){ flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }
    AudioSys.sfx('bomb');
  },1500);
  setTimeout(()=>{
    text.textContent='恭喜！您升级到更高的段位了！您现在的段位是：'+TIERS[tier].name;
    text.classList.add('show');
  },2050);
  setTimeout(()=>{
    ov.classList.remove('show');
    icon.className='tierup-icon';
    if(rs) rs.style.display='flex';
  },4600);
}

/* ---------------- 历史战绩 ---------------- */
function openHistory(){
  const d=loadData();
  const m=$('rkHistoryModal'), list=$('rkHistoryList');
  if(!m||!list) return;
  list.innerHTML='';
  if(!d.history.length){
    const e=document.createElement('div');
    e.className='rkm-empty';
    e.textContent='还没有赛季记录';
    list.appendChild(e);
  }else{
    d.history.forEach(h=>{
      const row=document.createElement('div');
      row.className='rkm-row';
      const a=document.createElement('div');
      a.className='rkm-s';
      a.textContent=h.s+'赛季';
      const b=document.createElement('div');
      b.className='rkm-d';
      b.textContent='最高段位：'+h.tier+'  '+h.sub+'　最高奖杯数：'+h.cups;
      row.appendChild(a); row.appendChild(b);
      list.appendChild(row);
    });
  }
  m.classList.add('show');
}

/* ---------------- 退出对局 ---------------- */
function leaveBattle(toLobby){
  if(S.active) S.active=false;
  const _d=loadData(); if(_d.pending){ _d.pending=null; saveData(); }
  if(S.tid){ clearInterval(S.tid); S.tid=null; }
  clearTimers();
  AudioSys.music('');
  gameScreen.className='screen game-screen';
  gameScreen.style.display='none';
  const hud=$('rankedHud'); if(hud) hud.style.display='none';
  clearRkBoxes();
  ['rkMeAva','rkFoeAva'].forEach(id=>{ const el=$(id); if(el) el.classList.remove('blink'); });
  initKeyboard();
  if(toLobby){
    const l=$('rankedScreen');
    if(l) l.style.display='flex';
    renderLobby();
  }else{
    startScreen.style.display='flex';
    initStartDecor();
    renderCoins();
  }
}

/* ---------------- 初始化与事件 ---------------- */
function init(){
  loadData();
  settleAbandoned();
  try{ backfillRankKeys(); }catch(e){}   // v4.5.0：老玩家段位钥匙补发（一次性）
  renderEntry();
  const entry=$('rankedEntry');
  if(entry) entry.addEventListener('click',()=>{
    AudioSys.sfx('click');
    startScreen.style.display='none';
    const rs=$('rankedResultScreen'); if(rs) rs.style.display='none';
    const l=$('rankedScreen'); if(l) l.style.display='flex';
    renderLobby();
  });
  const back=$('rankedBackBtn');
  if(back) back.addEventListener('click',()=>{
    AudioSys.sfx('click');
    const l=$('rankedScreen'); if(l) l.style.display='none';
    startScreen.style.display='flex';
    initStartDecor();
    renderCoins();
    renderEntry();
  });
  const fight=$('rlFightBtn');
  if(fight) fight.addEventListener('click',()=>startMatch('duel'));
  const tourney=$('rlTourneyBtn');
  if(tourney) tourney.addEventListener('click',()=>startMatch('legend'));
  const quit=$('rkQuit');
  if(quit) quit.addEventListener('click',e=>{ e.preventDefault(); quitBattle(); });
  const hist=$('rlHistoryBtn');
  if(hist) hist.addEventListener('click',()=>{ AudioSys.sfx('click'); openHistory(); });
  const hc=$('rkHistoryClose');
  if(hc) hc.addEventListener('click',()=>{ const m=$('rkHistoryModal'); if(m) m.classList.remove('show'); });
  const rrBack=$('rrBackBtn');
  if(rrBack) rrBack.addEventListener('click',()=>{
    AudioSys.sfx('click');
    const rs=$('rankedResultScreen'); if(rs) rs.style.display='none';
    const l=$('rankedScreen'); if(l) l.style.display='flex';
    // 回到大厅前把 cups 变化同步到界面
    const d=loadData();
    renderLobby();
    renderCoins();
  });
  const hm=$('rkHistoryModal');
  if(hm) hm.addEventListener('click',e=>{ if(e.target===hm) hm.classList.remove('show'); });
  // 桌面键盘：数字 / 负号 / 退格 / 回车；Tab 切答题框
  document.addEventListener('keydown',e=>{
    if(!S.active||S.locked||!S.q) return;
    const k=e.key;
    if(k>='0'&&k<='9') onNumKey(k);
    else if(k==='-'||k==='−') onNumKey('−');
    else if(k==='Backspace'||k==='Delete'){ e.preventDefault(); onNumKey('删除'); }
    else if(k==='Enter') onNumKey('提交');
    else if(k==='Tab'){ e.preventDefault(); S.sel=(S.sel+1)%Math.max(1,S.inputs.length); renderBoxes(); }
  });
  // 赛季倒计时在窗口聚焦时刷新
  window.addEventListener('focus',()=>{ if($('rankedScreen')&&$('rankedScreen').style.display==='flex') renderLobby(); });
  /* v4.1.0：设置项「段位保护」（默认开启；老存档没有该字段时补 true）
     设置面板 DOM 在脚本之后解析，故除立即尝试外还挂一次 DOMContentLoaded。 */
  try{
    if(typeof settings!=='undefined'&&typeof settings.rankProtect!=='boolean'){ settings.rankProtect=true; saveSettings(); }
  }catch(e){}
  bindProtectSwitch();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindProtectSwitch);
  if(ABANDON!==null&&ABANDON<0){
    setTimeout(()=>showMilestone('上次对局中途退出 · 判负 '+(ABANDON<0?'':'')+ABANDON+' 杯'),900);
  }
}

return {init:init,startMatch:startMatch,leaveBattle:leaveBattle,quitBattle:quitBattle,settleAbandoned:settleAbandoned,
        renderLobby:renderLobby,renderEntry:renderEntry,
        posOf:posOf,kOf:kOf,genQuestion:genQuestion,loadData:loadData,
        state:S,seasonRemainMs:seasonRemainMs,
        __dev:{beginBattle:beginBattle,ask:askNext,grade:grade,finish:finish,
               state:S,posOf:posOf,kOf:kOf,posFromIdx:posFromIdx,gen:genQuestion,
               data:()=>loadData(),save:saveData,groupOf:groupOf,types:GROUP_TYPES,
               qSys1x:qSys1x,qEq3:qEq3,qMul22Wide:qMul22Wide,clearRkBoxes:clearRkBoxes,qGain:qGain,
               qSys:qSys,qSys3:qSys3,sys3Build:sys3Build,eq3Build:eq3Build,EQ3_DCAP:EQ3_DCAP,
               protectFloor:protectFloor,protectOn:protectOn,PROTECT_CUPS:PROTECT_CUPS,
               triSlow:triSlow,TRI_SLOW:TRI_SLOW,eq3Slow:eq3Slow,slowFactor:slowFactor,EQ3_SLOW:EQ3_SLOW,
               sys2Slow:sys2Slow,SYS2_SLOW:SYS2_SLOW,qEq2:qEq2,ROOT_CAP:ROOT_CAP,EQ3_CAP:EQ3_CAP,EQ_COEF_CAP:EQ_COEF_CAP,
               pickType:pickType,weights:GROUP_W,riNZ:riNZ,
               legendDelta:legendDelta,winTrophy:winTrophy,killLeadOf:killLeadOf,
               tierUpAnim:tierUpAnim,renderHud:renderHud,koTrophy:koTrophy,markPending:markPending,rollSeason:rollSeason,seasonStartOf:seasonStartOf,seasonEndOf:seasonEndOf,seasonKeyOf:seasonKeyOf,
               gainPop:gainPop,updateLegendStand:updateLegendStand,backfillRankKeys:backfillRankKeys,
               TOURNEY_DELTA:TOURNEY_DELTA,duelScale:duelScale,LOSS_K:LOSS_K,startMatch:startMatch}};
})();
window.Ranked=Ranked;


