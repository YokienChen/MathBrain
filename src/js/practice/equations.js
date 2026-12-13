/* ================================================================
   v2.3.0 解方程模式（整数解、单变量 x；困难内容关 = 显示关）
   1-50 一次、51-100 二次、101-150 三次…每 50 关最高次 +1；
   101 起每 50 关分 5 区（每区 10 关）。
   简单/普通按难度倍率映射内容关（同 心算/比大小）。
   答题框数 = 最高次数；重根占位填 N/A；顺序不影响判题。
   ================================================================ */
let eqCoeffs=null;    // BigInt 系数数组（索引=次数），仅用于显示
let eqRoots=[];       // 去重后的整数解（升序 Number）
let eqInputs=[];      // 每个答题框内容：'' | '−3'(ASCII -) | 'N/A'
let eqRootMult={};    // v2.3.3：每个整数解的重数（综合除法算出），判题允许重根重复填
let eqSel=0;          // 当前选中框
let eqAxb=null;       // {a,b}：1-10 关 ax=b 展示格式
let eqQuadBuf=null;   // v2.5.0：41-50 关 kx²=m 缓冲题 {k,m,x}

const EQ_SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
function eqSup(n){ return String(n).split('').map(c=>EQ_SUP[+c]).join(''); }
// v2.3.1：部分 WebView 字体缺 U+2074（⁴）字形导致 4 次项显示成 x 而无次数——
// 内部字符串仍用 Unicode 上标（判题/验证不受影响），渲染时统一转 <sup>数字</sup>
function eqSupHtml(s){
  return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>'<sup>'+[...m].map(c=>EQ_SUP.indexOf(c)).join('')+'</sup>');
}
function eqDegree(s){ return Math.floor((s-1)/50)+1; }

// 关卡 → 生成配置
function eqConfig(s){
  const n=eqDegree(s);
  if(n===1){
    if(s<=10) return {kind:'axb', root:10, coeff:25};
    if(s<=20) return {kind:'lin', root:10, coeff:25};
    if(s<=35) return {kind:'lin', root:20, coeff:80};
    // v2.5.0：41-50 全换成 kx²=m 缓冲，避免第 50 关断层
    if(s<=50) return {kind:'quadBuffer'};
    return {kind:'lin', root:40, coeff:200};
  }
  if(n===2){
    // v2.5.0：51-55 系数不超出 ±6
    if(s<=55) return {n:n, p2:1,   p1:0,   p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:6,   root:5};
    if(s<=60) return {n:n, p2:1,   p1:0,   p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:10,  root:5};
    if(s<=70) return {n:n, p2:.92, p1:.08, p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:30,  root:10};
    if(s<=80) return {n:n, p2:.83, p1:.07, p0:.10,  leadMin:1,   leadMax:6,  leadPosP:1,  other:50,  root:20, zeroOk:false};
    if(s<=90) return {n:n, p2:.83, p1:.07, p0:.10,  leadMin:1,   leadMax:10, leadPosP:1,  other:100, root:30, zeroOk:false};
    return      {n:n, p2:.83, p1:.07, p0:.10,  leadMin:-25, leadMax:25, leadPosP:.8, other:200, root:40, zeroOk:false};
  }
  const blockStart=(n-1)*50+1;
  const zone=Math.min(4,Math.floor((s-blockStart)/10));   // 0..4
  const base=[
    {zone:0, k:n,   leadMin:1,   leadMax:1,   root:5,  small:0,  other:0,                  zeroOk:true },
    {zone:1, k:n-1, leadMin:1,   leadMax:1,   root:10, small:0,  other:0,                  zeroOk:true },
    {zone:2, k:n-2, leadMin:1,   leadMax:5,   root:20, small:5,  other:8*Math.pow(3,n-1),  zeroOk:false},
    {zone:3, k:n-2, leadMin:-8,  leadMax:8,   root:30, small:10, other:10*Math.pow(4,n-1), zeroOk:false},
    {zone:4, k:n-2, leadMin:-10, leadMax:10,  root:40, small:12, other:15*Math.pow(4,n-1), zeroOk:false}
  ][zone];
  base.n=n;
  return base;
}

// 在 |r|≤maxMag 内采一个未用过的整数根（zeroOk 控制 0）
function eqSampleFrom(maxMag,zeroOk,set,tries){
  for(let i=0;i<(tries||600);i++){
    let r=getRandomInt(0,maxMag);
    if(r===0&&!zeroOk) r=getRandomInt(1,maxMag);
    if(Math.random()<0.5) r=-r;
    if(!set.has(r)){ set.add(r); return true; }
  }
  return false;
}
// k 个互不相同的根；small>0 时保证至少一半 |r|≤small
function eqGenRoots(k,range,small,zeroOk){
  const avail=v=>2*v+1-(zeroOk?0:1);
  k=Math.max(1,Math.min(k,avail(range)));
  const needSmall=small>0?Math.min(Math.ceil(k/2),avail(small)):0;
  const set=new Set();
  for(let i=0;i<needSmall;i++) eqSampleFrom(Math.min(small,range),zeroOk,set);
  while(set.size<k){ if(!eqSampleFrom(range,zeroOk,set)) break; }
  let v=0;   // 兜底：0,±1,±2…（均在各区 small 范围内，"至少一半"约束仍成立）
  while(set.size<k){
    const cand=v;
    if(cand!==0||zeroOk){
      if(!set.has(cand)) set.add(cand);
      else if(cand!==0&&!set.has(-cand)) set.add(-cand);
    }
    v=v===0?1:(v>0?-v:-v+1);
  }
  return [...set];
}
// k 个不同根 → 次数为 deg 的重根多重集
function eqBuildMultiset(roots,deg){
  const arr=roots.slice();
  while(arr.length<deg) arr.push(roots[getRandomInt(0,roots.length-1)]);
  return arr;
}
// A·Π(x−r)：BigInt 系数数组（索引=次数）
function eqPolyFrom(multiset,lead){
  let coeffs=[BigInt(lead)];
  multiset.forEach(r=>{
    const next=new Array(coeffs.length+1).fill(0n);
    for(let i=0;i<coeffs.length;i++){
      next[i]+=-BigInt(r)*coeffs[i];
      next[i+1]+=coeffs[i];
    }
    coeffs=next;
  });
  return coeffs;
}
// v2.3.3：整数根 r 在多项式中出现几次（升幂系数数组，BigInt 综合除法）
function eqRootMultiplicity(coeffs,r){
  let c=coeffs.slice(),m=0;
  const rb=BigInt(r);
  while(c.length>1){
    const d=c.length-1;
    const q=new Array(d);          // 商：升幂 q[0..d-1]
    q[d-1]=c[d];
    for(let i=d-2;i>=0;i--) q[i]=c[i+1]+rb*q[i+1];
    if(c[0]+rb*q[0]!==0n) break;   // 余数
    c=q; m++;
  }
  return m;
}
// 二次方程 Ax²+bx+c=0 是否有整数根（Number 输入）
function eqHasIntRoot2(A,b,c){
  const D=b*b-4*A*c;
  if(D<0) return false;
  const s=Math.round(Math.sqrt(D));
  if(s*s!==D) return false;
  const den=2*A;
  return ((-b+s)%den===0)&&((-b-s)%den===0);
}
// 最高次项系数（91-100 关：±25 且不为 0，正概率 80%）
function eqPickLead(cfg){
  if(cfg.leadMin===cfg.leadMax) return BigInt(cfg.leadMin);
  if(cfg.leadMin>0) return BigInt(getRandomInt(cfg.leadMin,cfg.leadMax));
  const mag=getRandomInt(1,Math.max(Math.abs(cfg.leadMin),cfg.leadMax));
  return BigInt(Math.random()<(cfg.leadPosP!==undefined?cfg.leadPosP:0.5)?mag:-mag);
}

function generateEquation(s){
  const cfg=eqConfig(s);
  let coeffs=null,roots=[];
  eqAxb=null; eqQuadBuf=null;
  if(cfg.kind==='quadBuffer'){
    // v2.5.0：kx²=m，x 为整数解，k=1~4；两个答题框填 ±x
    const k=getRandomInt(1,4);
    const x=getRandomInt(1,8)*(Math.random()<0.5?-1:1);
    const m=k*x*x;
    eqQuadBuf={k:k,m:m,x:x};
    coeffs=[BigInt(-m),0n,BigInt(k)];
    roots=[-Math.abs(x),Math.abs(x)].sort((a,b)=>a-b);
  }else if(cfg.kind==='axb'){
    const r=getRandomInt(0,cfg.root);
    const aMax=r===0?cfg.coeff:Math.max(1,Math.floor(cfg.coeff/r));
    const a=getRandomInt(1,aMax);
    eqAxb={a:a,b:a*r};
    coeffs=[BigInt(-a*r),BigInt(a)];
    roots=[r];
  }else if(cfg.kind==='lin'){
    const r=getRandomInt(0,cfg.root)*(Math.random()<0.5?-1:1);
    const aMax=Math.max(1,r===0?cfg.coeff:Math.min(cfg.coeff,Math.floor(cfg.coeff/Math.abs(r))));
    let a=0; do{ a=getRandomInt(-aMax,aMax); }while(a===0);
    coeffs=[BigInt(-a*r),BigInt(a)];
    roots=[r];
  }else if(cfg.n===2){
    const roll=Math.random();
    const two=roll<cfg.p2, one=!two&&roll<cfg.p2+cfg.p1;
    if(!two&&!one){
      // v2.3.3：无解必须是判别式 < 0（无实数解），不能把"有实数解但非整数"混进来
      // v2.5.0：无解题最高次项系数一律为 1，避免「通通 N/A」送分
      for(let t=0;t<600;t++){
        const A=1n;
        const cMag=getRandomInt(1,cfg.other);
        const c=(A>0n)?BigInt(cMag):-BigInt(cMag);   // c 与 A 同号 → 4Ac>0，才可能 D<0
        const maxB=Math.min(cfg.other,Math.floor(Math.sqrt(Math.max(0,Number(4n*A*c)-1))));
        const b=getRandomInt(-maxB,maxB);
        if(BigInt(b)*BigInt(b)-4n*A*c<0n){ coeffs=[c,BigInt(b),A]; roots=[]; break; }
      }
      if(!coeffs){ coeffs=[1n,0n,1n]; roots=[]; }      // 兜底 x²+1=0（D=-4）
    }else{
      const lead=eqPickLead(cfg);
      const B=BigInt(cfg.other);
      for(let t=0;t<800;t++){
        const rs=eqGenRoots(one?1:2,cfg.root,0,cfg.zeroOk!==false);
        const c=eqPolyFrom(eqBuildMultiset(rs,2),lead);
        if(c[0]<=B&&c[0]>=-B&&c[1]<=B&&c[1]>=-B){ coeffs=c; roots=rs.slice().sort((x,y)=>x-y); break; }
      }
      if(!coeffs){ // 兜底：缩根保约束
        const rs=eqGenRoots(one?1:2,Math.min(cfg.root,5),0,cfg.zeroOk!==false);
        coeffs=eqPolyFrom(eqBuildMultiset(rs,2),1n);
        roots=rs.slice().sort((x,y)=>x-y);
      }
    }
  }else{
    const n=cfg.n;
    let k;
    if(cfg.zone===0) k=n;
    else if(cfg.zone===1) k=Math.random()<0.5?n:n-1;
    else k=getRandomInt(Math.max(1,n-2),n);
    const lead=eqPickLead(cfg);
    const B=cfg.other>0?BigInt(cfg.other):null;
    for(let t=0;t<900;t++){
      const rs=eqGenRoots(k,cfg.root,cfg.small,cfg.zeroOk);
      const c=eqPolyFrom(eqBuildMultiset(rs,n),lead);
      if(B&&!c.slice(0,c.length-1).every(v=>v>=-B&&v<=B)) continue;   // 非最高次系数约束
      coeffs=c; roots=rs.slice().sort((x,y)=>x-y); break;
    }
    if(!coeffs){ // 兜底：全 ±5、首一
      const rs=eqGenRoots(Math.max(1,Math.min(k,10)),5,0,cfg.zeroOk);
      coeffs=eqPolyFrom(eqBuildMultiset(rs,n),1n);
      roots=rs.slice().sort((x,y)=>x-y);
    }
  }
  eqCoeffs=coeffs;
  eqRoots=roots;
  eqRootMult={};                                  // v2.3.3：重数表随题目一起更新
  roots.forEach(r=>{ eqRootMult[r]=eqRootMultiplicity(coeffs,r); });
}

// 系数 → 方程字符串（首一项省略 +，负用 −，系数 1 省略，上标次数）
function eqFormat(coeffs){
  const parts=[];
  for(let p=coeffs.length-1;p>=0;p--){
    const c=coeffs[p];
    if(c===0n) continue;
    const neg=c<0n, a=neg?-c:c;
    const body=p===0?a.toString():((a===1n?'x':a.toString()+'x')+(p>1?eqSup(p):''));
    parts.push((parts.length===0?(neg?'−':''):(neg?' − ':' + '))+body);
  }
  if(parts.length===0) parts.push('0');
  return parts.join('')+' = 0';
}
function generateEquationProblem(s){
  generateEquation(s);
  const n=eqDegree(s);
  // v2.5.0：kx²=m 缓冲是二次形式，虽然内容关仍属一元段，但需两个答题框
  const boxCount=eqQuadBuf?Math.max(2,n):n;
  eqInputs=new Array(boxCount).fill('');
  eqSel=0;
  if(eqAxb){
    currentProblem=(eqAxb.a===1?'':eqAxb.a)+'x = '+eqAxb.b;
  }else if(eqQuadBuf){
    currentProblem=(eqQuadBuf.k===1?'':eqQuadBuf.k)+'x² = '+eqQuadBuf.m;
  }else{
    currentProblem=eqFormat(eqCoeffs);
  }
  currentAnswer=eqRoots.join(',');   // 占位：判题走 eqRoots
}

