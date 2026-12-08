/* ==========================================================================
   v4.0.7 排位战模式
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
  [0,100,200,300],
  [400,600,800,1000,1200,1400],
  [1600,1900,2200],
  [2500,2800,3100],
  [3400,3800,4200,4600],
  [5000,5500,6000],
  [6500,7000,7500],
  [8000,8600,9300,10000]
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
const LOSS_K=[0,0.4,0.7,0.9,1,1.05,1.1];          // 失败扣除对方所得 × k
const LEGEND_DELTA=[32,25,10,3,0,-8,-15,-25,-30,-40];
/* v4.0.7：10000 杯以上，每 +400 杯按名次追加扣杯；前三名有保底 */
const LEGEND_EXTRA=[1,1,1,1,2,2,3,3,4,4];
function legendDelta(cups,rank){
  const i=clamp(rank-1,0,9);
  const steps=Math.max(0,Math.floor((Math.max(0,Math.round(Number(cups)||0))-10000)/400));
  let d=LEGEND_DELTA[i]-steps*LEGEND_EXTRA[i];
  if(i===0) d=Math.max(20,d);
  else if(i===1) d=Math.max(15,d);
  else if(i===2) d=Math.max(0,d);
  return d;
}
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
  return {t:0,s:0,idx:0,start:0,next:100};
}
function posText(p){ return TIERS[p.t].name+' · '+TIERS[p.t].subs[p.s]; }
function posFromIdx(i){
  for(let t=TIERS.length-1;t>=0;t--){
    if(i>=SUB_BASE[t]) return {t:t,s:i-SUB_BASE[t]};
  }
  return {t:0,s:0};
}
/* 对手速率 k（v4.0.7）
   —— 博士及以下统一 0.06；再往上每小段 +0.002（博士后 0.062 … 半决赛 0.07）；
   —— 8000 杯起每 +200 杯 +0.002（10000 杯正好 0.09）；
   —— 10000 杯以上每 +200 杯 ×1.02。 */
function kOf(cups){
  const c=Math.max(0,Math.round(Number(cups)||0));
  if(c>=10000) return Math.round(0.09*Math.pow(1.02,Math.floor((c-10000)/200))*100000)/100000;
  if(c>=8000) return Math.round((0.07+0.002*Math.floor((c-8000)/200))*1000)/1000;
  const p=posOf(c);
  if(p.idx<=21) return 0.06;                       // 博士及以下
  return Math.round((0.06+(p.idx-21)*0.002)*1000)/1000;
}

/* ---------------- 存档 ---------------- */
let DATA=null;
function defaultData(){
  return {cups:0,seasonKey:'',maxCups:0,maxIdx:0,subSeen:[0],
          ever:[true,false,false,false,false,false,false,false],history:[],
          pending:null};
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
    if(d.cups>=3400) d.cups=Math.min(7500,3400+Math.round((d.cups-3400)/2));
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
function qMul11(){ const a=ri(2,9),b=ri(2,9); return numQ(a+' × '+b,a*b); }
function qMul12(){ const a=ri(2,9),b=ri(11,99); return numQ(a+' × '+b,a*b); }
function qMul22(){ const a=ri(11,30),b=ri(11,30); return numQ(a+' × '+b,a*b); }
/* v4.0.6：11~99 的乘法，至少有一个因数 ≥ minOne（初三 30，高中及以上 50） */
function qMul22Wide(minOne){
  const mo=minOne||30;
  let a=ri(11,99),b=ri(11,99);
  if(a<mo&&b<mo){
    if(Math.random()<0.5) a=ri(mo,99); else b=ri(mo,99);
  }
  return numQ(a+' × '+b,a*b);
}
/* v4.0.5：三位×三位因数上限分段——高中 <200，大学及以上 <500 */
function qMul33(max){
  const hi=Math.max(101,Math.min(999,Math.round(max||999)));
  const a=ri(101,hi),b=ri(101,hi);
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
function qEq2(rmin,rmax,aLv){
  let r1=ri(rmin,rmax), r2=ri(rmin,rmax);
  let guard=0;
  while(r1===r2&&guard++<40) r2=ri(rmin,rmax);
  if(r1===r2) r2=r1+1;
  const a=pick(aLv||[1,1,1,2]);
  return {kind:'eq',html:eq2Text(a,r1,r2),ans:[String(r1),String(r2)],labels:['x₁','x₂']};
}
/* v4.0.6：简单一元三次——整数根，x³ = r³、x³ + b = r³ + b、x³ − b = r³ − b */
function qEq3(){
  const r=ri(2,12), c=r*r*r;
  const form=ri(0,2);
  let s;
  if(form===0){
    s='x³ = '+c;
  }else if(form===1){
    const b=ri(1,30);
    s='x³ + '+b+' = '+(c+b);
  }else{
    const b=ri(1,Math.max(1,c-1));
    s='x³ − '+b+' = '+(c-b);
  }
  return numQ(s,r,'x');
}
/* 比大小（v4.0.3 平衡性调整）
   —— 两侧数值比例受控：小学~高中 90%~96%，大学及以上 94%~99%
   —— 等号按概率出现：小学~高中 20%，大学及以上 15%
   bal={lo,hi,eqP} */
function cmpRatio(a,b){
  const s=Math.min(a,b), l=Math.max(a,b);
  return l>0?s/l:0;
}
/* a × b 与 b × a 视为同一式，避免出成送分题 */
function cmpSwapped(h1,h2){
  const p1=h1.split(' × '), p2=h2.split(' × ');
  return p1.length===2&&p2.length===2&&p1[0]===p2[1]&&p1[1]===p2[0];
}
function cmpPool(minV,maxV,opt){
  opt=opt||{};
  const out=[];
  const push=(h,v)=>{ if(v>=minV&&v<=maxV) out.push({h:h,v:v}); };
  if(opt.pow){
    for(let b=2;b<=12;b++){
      for(let e=2;e<=15;e++){
        const v=Math.pow(b,e);
        if(v>=minV&&v<=maxV) push(b+'<sup>'+e+'</sup>',v);
      }
    }
  }
  // v4.0.7：初中三段用自定义因数区间，直接随机生成候选式
  if(opt.fac){
    const f=opt.fac;
    for(let i=0;i<420;i++){
      const a=ri(f[0],f[1]), b=ri(f[0],f[1]);
      push(a+' × '+b,a*b);
    }
    return out;
  }
  // 小因数网格：保证低值区有足够密度的近似对
  if(!opt.big){
    for(let a=2;a<=9;a++){
      for(let b=2;b<=99;b++) push(a+' × '+b,a*b);
    }
  }
  const pairs=opt.pairs||[[2,9,2,9],[2,9,11,99],[11,99,2,9]];
  for(let i=0;i<140;i++){
    for(const pr of pairs){
      const a=ri(pr[0],pr[1]), b=ri(pr[2],pr[3]);
      push(a+' × '+b,a*b);
    }
  }
  if(opt.add){
    for(let i=0;i<50;i++){
      const a=ri(Math.max(10,Math.floor(maxV*0.35)),maxV), b=ri(10,Math.max(11,Math.floor(maxV*0.45)));
      push(a+' + '+b,a+b);
      if(a>b) push(a+' − '+b,a-b);
    }
  }
  return out;
}
/* 等号题：同值不同式 */
function cmpEqual(minV,maxV,opt,pool){
  const by={};
  pool.forEach(x=>{ (by[x.v]=by[x.v]||[]).push(x); });
  const keys=[];
  for(const k in by){ if(by[k].length>1) keys.push(+k); }
  for(let t=0;t<40&&keys.length;t++){
    const arr=by[pick(keys)];
    for(let i=0;i<arr.length;i++){
      for(let j=i+1;j<arr.length;j++){
        if(arr[i].h!==arr[j].h&&!cmpSwapped(arr[i].h,arr[j].h)){
          return [arr[i],arr[j]];
        }
      }
    }
  }
  if(opt.fac){
    // v4.0.7 初中：在自定义因数区间里找 a·b = c·d（两组不同写法）
    const f=opt.fac;
    for(let t=0;t<300;t++){
      const a=ri(f[0],f[1]), b=ri(f[0],f[1]);
      const v=a*b;
      if(v<minV||v>maxV) continue;
      const c=ri(f[0],f[1]);
      if(v%c) continue;
      const d=v/c;
      if(d<f[0]||d>f[1]) continue;
      if((c===a&&d===b)||(c===b&&d===a)) continue;
      return [{h:a+' × '+b,v:v},{h:c+' × '+d,v:v}];
    }
    return null;
  }
  if(opt.big){
    // 大学：a·b·c·d 拆成两组乘积，恒等
    for(let t=0;t<80;t++){
      const a=ri(11,31),b=ri(11,31),c=ri(11,31),d=ri(11,31);
      const ab=a*b, ac=a*c, cd=c*d, bd=b*d;
      if([ab,ac,cd,bd].some(x=>x<100||x>999)) continue;
      const v=ab*cd;
      if(v<minV||v>maxV) continue;
      if(ab+' × '+cd===ac+' × '+bd) continue;
      return [{h:ab+' × '+cd,v:v},{h:ac+' × '+bd,v:v}];
    }
  }else{
    // 小学/初中：a·b·c 结合律换式
    for(let t=0;t<80;t++){
      const a=ri(4,9),b=ri(4,9),c=ri(5,9);
      const ab=a*b, bc=b*c, v=ab*c;
      if(ab<10||ab>99||bc<10||bc>99) continue;
      if(v<minV||v>maxV) continue;
      if(ab+' × '+c===a+' × '+bc) continue;
      return [{h:ab+' × '+c,v:v},{h:a+' × '+bc,v:v}];
    }
  }
  return null;
}
/* 比例落在 [lo,hi] 的一对 */
function cmpClose(pool,lo,hi){
  const n=pool.length;
  for(let t=0;t<600;t++){
    const a=pool[ri(0,n-1)], b=pool[ri(0,n-1)];
    if(!a||!b||a.h===b.h) continue;
    const r=cmpRatio(a.v,b.v);
    if(r>=lo&&r<=hi) return [a,b];
  }
  const s=pool.slice().sort((x,y)=>x.v-y.v);
  for(let t=0;t<200;t++){
    const i=ri(0,s.length-1), v=s[i].v;
    if(!(v>0)) continue;
    const win=[];
    for(let j=i+1;j<s.length;j++){
      const r=v/s[j].v;
      if(r>hi) continue;
      if(r<lo) break;
      win.push(j);
    }
    if(win.length){
      const j=pick(win);
      if(s[j].h!==s[i].h&&!cmpSwapped(s[i].h,s[j].h)) return [s[i],s[j]];
    }
  }
  return null;
}
/* 兜底：现造一对近似乘积 */
function cmpNearConstruct(minV,maxV,opt,lo,hi){
  // v4.0.7：初中三段——在自定义因数区间里现造近似乘积对
  if(opt.fac){
    const f=opt.fac;
    for(let t=0;t<400;t++){
      const a=ri(f[0],f[1]), b=ri(f[0],f[1]);
      const v1=a*b;
      if(v1<minV||v1>maxV) continue;
      const r=lo+Math.random()*(hi-lo);
      const target=v1*r;
      const span=Math.max(1,Math.round(a*0.25));
      const c=clamp(a+ri(-span,span),f[0],f[1]);
      const d=Math.round(target/c);
      if(d<f[0]||d>f[1]) continue;
      const v2=c*d;
      if(v2<minV||v2>maxV) continue;
      const h1=a+' × '+b, h2=c+' × '+d;
      if(h1===h2||cmpSwapped(h1,h2)) continue;
      const rr=cmpRatio(v1,v2);
      if(rr>=lo&&rr<=hi) return [{h:h1,v:v1},{h:h2,v:v2}];
    }
    return null;
  }
  for(let t=0;t<240;t++){
    let a,b,c,d;
    if(opt.big){ a=ri(100,999); b=ri(100,999); }
    else { a=ri(2,9); b=ri(2,99); }
    const v1=a*b;
    if(v1<minV||v1>maxV) continue;
    const r=lo+Math.random()*(hi-lo);
    const target=v1*r;
    if(opt.big){
      c=clamp(a+ri(-80,80),100,999);
      d=Math.round(target/c);
      if(d<100||d>999) continue;
    }else{
      c=ri(2,9);
      d=Math.round(target/c);
      if(d<2||d>99) continue;
    }
    const v2=c*d;
    if(v2<minV||v2>maxV) continue;
    const h1=a+' × '+b, h2=c+' × '+d;
    if(h1===h2||cmpSwapped(h1,h2)) continue;
    const rr=cmpRatio(v1,v2);
    if(rr>=lo&&rr<=hi) return [{h:h1,v:v1},{h:h2,v:v2}];
  }
  return null;
}
function qCmp(minV,maxV,opt){
  opt=opt||{};
  const lo=opt.lo==null?0.90:opt.lo;
  const hi=opt.hi==null?0.96:opt.hi;
  const eqP=opt.eqP==null?0.20:opt.eqP;
  const pool=cmpPool(minV,maxV,opt);
  if(pool.length<4) return qMul33(499);   // 兜底也不能退回一位数乘法
  let A=null,B=null;
  if(Math.random()<eqP){
    const pair=cmpEqual(minV,maxV,opt,pool);
    if(pair){ A=pair[0]; B=pair[1]; }
  }
  if(!A){
    const pair=cmpClose(pool,lo,hi)||cmpNearConstruct(minV,maxV,opt,lo,hi);
    if(pair){ A=pair[0]; B=pair[1]; }
  }
  if(!A){ A=pool[0]; B=pool[1]; }
  const ans=A.v>B.v?'>':(A.v<B.v?'<':'=');
  return {kind:'cmp',html:A.h+' ? '+B.h,ans:[ans],labels:null};
}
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
function qSys(n,rh){
  for(let att=0;att<60;att++){
    const M=[];
    for(let i=0;i<n;i++){
      const row=[];
      for(let j=0;j<n;j++) row.push(ri(-4,4));
      if(row.every(v=>v===0)) row[ri(0,n-1)]=ri(1,4);
      M.push(row);
    }
    if(Math.abs(detN(M))<1) continue;
    const sol=[];
    for(let j=0;j<n;j++) sol.push(ri(-rh,rh));
    const lines=M.map(row=>sysLineText(row,sol));
    return {kind:'sys',html:lines.map(l=>'<span class="sys-line">'+l+'</span>').join(''),
            ans:sol.map(String),labels:['x','y','z'].slice(0,n)};
  }
  return qEq1();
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
  if(a2===0) a2=2;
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
/* 比大小比例档：小学~高中 / 大学及以上 */
const CMP_BAL_SCHOOL={lo:0.90,hi:0.96,eqP:0.20};
const CMP_BAL_UNI={lo:0.94,hi:0.99,eqP:0.15};
const GROUP_TYPES={
  0:['add10'],
  1:['add20'],
  2:['add40'],
  3:['addBig','mul11','mul12','cmpBasic'],
  4:['addBigND','mul11','mul12','mul22','eq1'],         // 四~五年级：保留一位数×一位数
  5:['addBigND','mul12','mul22','eq1'],                 // 六年级：删一位数×一位数
  6:['mul12','mul22','cmpC1','sys1x'],                  // 初一：比大小 500~4000
  7:['mul22','cmpC2','eq2s','sys2s'],                   // 初二：比大小 2000~20000
  8:['mul22w','cmpC3','eq2m','sys2m'],                  // 初三：比大小 5000~80000
  9:['mul22w50','mul33h','cmpHS','eq2m','sys2m'],       // 高中：不出两因数都 <50，比大小 2.5w~15w
  10:['mul33u','cmpHS','eq2l','sys3'],                  // 大学：三位×三位 <500，比大小 2.5w~15w
  11:['mul33u','eq3','sys3','cmpTop']                   // 研究生及以上：三次 / 三元一次 / 5w~50w
};
function genByType(t,bal){
  const b=bal||CMP_BAL_SCHOOL;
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
    case 'cmpBasic': return qCmp(10,1000,{pairs:[[2,9,2,9],[2,9,11,99],[11,99,2,9],[100,999,2,9]],add:true,lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpPow25': return qCmp(30,2500,{pow:true,pairs:[[2,9,2,9],[2,9,11,99],[11,99,2,9],[100,999,2,9],[100,999,100,999]],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpPow40': return qCmp(100,40000,{pow:true,pairs:[[2,9,2,9],[2,9,11,99],[11,99,2,9],[100,999,2,9],[100,999,100,999],[11,99,11,99]],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpC1': return qCmp(500,4000,{fac:[10,70],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpC2': return qCmp(2000,20000,{fac:[30,150],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpC3': return qCmp(5000,80000,{fac:[50,300],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpHS': return qCmp(25000,150000,{pow:true,big:true,pairs:[[100,999,100,999],[100,400,100,999],[400,999,100,400]],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'cmpTop': return qCmp(50000,500000,{pow:true,big:true,pairs:[[100,999,100,999],[100,999,200,999],[200,999,100,999]],lo:b.lo,hi:b.hi,eqP:b.eqP});
    case 'eq3': return qEq3();
    case 'eq2s': return qEq2(2,12,[1,1,2]);
    case 'eq2m': return qEq2(3,20,[1,1,2,3]);
    case 'eq2l': return qEq2(4,30,[1,2,3,4]);
    case 'sys2s': return qSys(2,12);
    case 'sys2m': return qSys(2,20);
    case 'sys3': return qSys(3,15);
    case 'sys1x': return qSys1x(8);
    default: return qAdd10();
  }
}
function genQuestion(cups){
  const g=groupOf(posOf(cups));
  const types=GROUP_TYPES[g]||GROUP_TYPES[0];
  const q=genByType(pick(types), g>=10?CMP_BAL_UNI:CMP_BAL_SCHOOL);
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
  startMs:0,elapsed:0,lastEl:0,
  limit:120,phaseEnd:0,round:0,
  myScore:0,foeScore:0,foe:null,foeName:'',
  q:null,qStart:0,wrong:0,locked:false,
  inputs:[],sel:0,kbKind:'',
  leadMe:0,leadFoe:0,koTick:-1,koNeed:2000,
  players:null,tid:null,tms:[]
};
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
function foeAnswer(sec){
  return Math.max(1000,Math.round(2000-sec*80));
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
  const fb=$('rlFightBtn');
  if(fb){
    const locked=seasonLocked();
    fb.disabled=locked;
    fb.textContent=locked?'赛季更新中':'开 战';
  }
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
function renderBoxes(){
  const wrap=$('rkBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  const q=S.q;
  if(!q||q.kind==='cmp') return;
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
  if(kind==='cmp'){
    kb.className='keyboard keyboard-compare';
    ['<','=','>'].forEach(ch=>{
      const b=document.createElement('button');
      b.className='key key-cmp';
      b.textContent=ch;
      b.addEventListener('click',()=>submitCmp(ch));
      kb.appendChild(b);
    });
  }else{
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
function submitCmp(ch){
  if(!S.active||S.locked||!S.q) return;
  S.inputs=[ch];
  grade();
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
  }else if(q.kind==='cmp'){
    ok=(S.inputs[0]===q.ans[0]);
  }
  if(ok){
    S.locked=true;
    const gain=Math.max(1000,Math.round(2000-(t+4*S.wrong)*80));
    S.myScore+=gain;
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
    AudioSys.sfx('knife');
    problemText.style.color='#f44336';
    setTimeout(()=>{ if(S.active) problemText.style.color='#ffeb3b'; },320);
    S.inputs=S.inputs.map(()=>'');
    S.sel=0;
    renderBoxes();
  }
}
function gainPop(v){
  const meP=$('rkMePts');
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
  renderKeyboard(S.q.kind==='cmp'?'cmp':'num');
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
function startMatch(){
  if(S.busy||S.active) return;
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
  S.tms.push(setTimeout(()=>{
    const ov=$('mmOverlay');
    if(ov) ov.classList.remove('show');
    beginBattle();
  },7200));
}
function beginBattle(){
  S.busy=false;
  S.active=true;
  S.legend=posOf(loadData().cups).t===7;
  S.myScore=0; S.foeScore=0; S.wrong=0; S.locked=false;
  S.leadMe=0; S.leadFoe=0; S.koTick=-1; S.kbKind='';
  S.elapsed=0; S.lastEl=0; S.round=0;
  const cups=loadData().cups;
  S.koNeed=killLeadOf(cups);
  S.limit=S.legend?220:(posOf(cups).t>=3?180:120);
  S.phaseEnd=60;

  // 画面切换
  document.querySelectorAll('.screen').forEach(el=>{ if(el!==gameScreen) el.style.display='none'; });
  gameScreen.className='screen game-screen ranked'+(S.legend?' legend':'');
  gameScreen.style.display='flex';
  const hud=$('rankedHud'); if(hud) hud.style.display='flex';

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
  showCatBubble('加油！干掉他！');
  clearTimeout(catBubbleTimer);
  catBubbleTimer=setTimeout(()=>{ if(catBubble) catBubble.classList.remove('show'); },4200);

  S.startMs=Date.now();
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
  if(S.legend) tickLegend(el,dt);
  else tickDuel(el,dt);
  renderHud();
  if(el-(S._pendT||0)>2){ S._pendT=el; markPending(false); }
}
function tickDuel(el,dt){
  const f=S.foe;
  if(f){
    let guard=0;
    while(f.nextT<=el&&guard++<50&&S.active){
      const sec=f.nextT-(f._prev||0);
      f.score+=Math.max(1000,Math.round(2000-sec*80));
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
    while(p.nextT<=el&&guard++<60){
      const sec=p.nextT-(p._prev||0);
      p.score+=Math.max(1000,Math.round(2000-sec*80));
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

/* ---------------- 中途退出 ---------------- */
function markPending(force){
  const d=loadData();
  const p={foe:Math.round(S.foeScore||0),my:Math.round(S.myScore||0),legend:!!S.legend,t:Date.now()};
  if(!force&&d.pending&&d.pending.foe===p.foe&&d.pending.my===p.my&&d.pending.legend===p.legend) return;
  d.pending=p;
  saveData();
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
    delta=-Math.round(foeGain*(LOSS_K[pBefore.t]!==undefined?LOSS_K[pBefore.t]:0));
  }
  const after=Math.max(0,before+delta);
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
    delta=koTrophy(S.elapsed);
    foeScore=S.foeScore;      // 速胜也要显示敌方得分（结算五项齐全）
  }else if(kind==='ko-lose'){
    win=false; byKO=true;
    title='失败'; cls='lose';
    const foeGain=koTrophy(S.elapsed);
    delta=-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0));
    foeScore=S.foeScore;
  }else if(kind==='score-win'){
    win=true;
    title='胜利！'; cls='win';
    const lead=S.myScore-S.foeScore;
    delta=winTrophy(lead,killLeadOf(before));
    foeScore=S.foeScore;
  }else if(kind==='score-lose'){
    win=false;
    title='失败'; cls='lose';
    const foeLead=S.foeScore-S.myScore;
    const foeGain=winTrophy(foeLead,killLeadOf(before));
    delta=-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0));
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
      delta=-Math.round(foeGain*(LOSS_K[k]!==undefined?LOSS_K[k]:0));
    }
  }else{
    title='平局'; cls='draw'; delta=0; foeScore=S.foeScore;
  }
  d.pending=null;                     // 正常结算 → 清除待结算标记

  const after=Math.max(0,before+delta);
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

  const res={
    title:title,cls:cls,win:win,
    myScore:Math.round(S.myScore),foeScore:foeScore===null?null:Math.round(foeScore),
    delta:delta,rank:rank,before:before,after:after,
    pos:pAfter,coins:coins,newTier:newTier
  };
  showResult(res);
}
function grantSubCoins(d){
  const p=posOf(d.cups);
  let top=-1;
  d.subSeen.forEach(i=>{ if(i>top) top=i; });
  let got=0, names=[];
  for(let i=top+1;i<=p.idx;i++){
    if(d.subSeen.indexOf(i)<0){
      d.subSeen.push(i);
      const c=SUB_FLAT[i]||0;
      const ip=posFromIdx(i);
      if(c>0){
        addCoins(c);
        got+=c;
        names.push(TIERS[ip.t].subs[ip.s]+' +'+c);
        renderCoins();
      }
    }
  }
  if(got>0){
    setTimeout(()=>showMilestone('首次达到新段位 · 金币 +'+got),700);
  }
  return got;
}
function showResult(res){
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
    cupRow.textContent='🏆 '+(res.delta>0?'+':'')+res.delta;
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
  if(fight) fight.addEventListener('click',()=>startMatch());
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
  // 桌面键盘：数字 / 负号 / 退格 / 回车；比大小用 < = >；Tab 切答题框
  document.addEventListener('keydown',e=>{
    if(!S.active||S.locked||!S.q) return;
    const k=e.key;
    if(S.q.kind==='cmp'){
      if(k==='<'||k==='='||k==='>'){ e.preventDefault(); submitCmp(k); }
      return;
    }
    if(k>='0'&&k<='9') onNumKey(k);
    else if(k==='-'||k==='−') onNumKey('−');
    else if(k==='Backspace'||k==='Delete'){ e.preventDefault(); onNumKey('删除'); }
    else if(k==='Enter') onNumKey('提交');
    else if(k==='Tab'){ e.preventDefault(); S.sel=(S.sel+1)%Math.max(1,S.inputs.length); renderBoxes(); }
  });
  // 赛季倒计时在窗口聚焦时刷新
  window.addEventListener('focus',()=>{ if($('rankedScreen')&&$('rankedScreen').style.display==='flex') renderLobby(); });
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
               qSys1x:qSys1x,qEq3:qEq3,qMul22Wide:qMul22Wide,
               legendDelta:legendDelta,winTrophy:winTrophy,killLeadOf:killLeadOf,
               tierUpAnim:tierUpAnim,renderHud:renderHud,koTrophy:koTrophy,markPending:markPending,rollSeason:rollSeason,seasonStartOf:seasonStartOf,seasonEndOf:seasonEndOf,seasonKeyOf:seasonKeyOf}};
})();
window.Ranked=Ranked;
