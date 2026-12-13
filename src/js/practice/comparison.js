/* ================= 比大小模式：出题系统 ================= */

// 上限表：两边中较大一边的值的上限；下限 = 0.6 × 上限
function compareCap(stage){
  if(stage<=5)   return 10;
  if(stage<=10)  return 30;
  if(stage<=20)  return 100;
  if(stage<=30)  return 300;
  if(stage<=40)  return 1000;
  if(stage<=50)  return 3000;
  if(stage<=60)  return 5000;
  if(stage<=70)  return 10000;
  if(stage<=80)  return 20000;
  if(stage<=90)  return 40000;
  if(stage<=100) return 80000;
  // 101 起每十关 ×2
  const k=Math.ceil((stage-100)/10);
  const cap=80000*Math.pow(2,k);
  return Math.min(cap,1e15);   // 防止浮点溢出（实际关卡远达不到）
}

// 大值/小值比例区间（小值 ÷ 大值）—— 越后面差距越小
// v8.3：100 关起按新分档
function compareRatio(stage){
  if(stage<=10)  return [0.60,0.75];
  if(stage<=20)  return [0.70,0.85];
  if(stage<=30)  return [0.80,0.90];
  if(stage<=40)  return [0.85,0.92];
  if(stage<=60)  return [0.87,0.94];
  if(stage<=99)  return [0.90,0.96];
  if(stage<=129) return [0.92,0.97];    // 100-129
  if(stage<=159) return [0.94,0.98];    // 130-159
  if(stage<=189) return [0.96,0.98];    // 160-189
  if(stage<=219) return [0.97,0.985];   // 190-219
  // v2.2.8：仅困难模式继续收紧上限（简单/普通保持 99% 不变），下限 98% 不变
  if(currentDifficulty==='hard'){
    if(stage>=500) return [0.98,0.9993];  // 500+
    if(stage>=420) return [0.98,0.9985];  // 420-499
    if(stage>=340) return [0.98,0.997];   // 340-419
    if(stage>=270) return [0.98,0.995];   // 270-339
  }
  return [0.98,0.99];                   // 220+
}

// 表达式类型解锁表：[左侧形状, 右侧形状]
// single=单个操作数, sum2=两项和, prod2=两项积, pow=幂
const COMPARE_TYPES=[
  {stage:1,  left:'sum2',  right:'single'},
  {stage:11, left:'sum2',  right:'sum2'},
  {stage:21, left:'prod2', right:'single'},
  {stage:31, left:'prod2', right:'sum2'},
  {stage:41, left:'prod2', right:'prod2'},
  {stage:51, left:'pow',   right:'single'},
  {stage:61, left:'pow',   right:'prod2'},
  {stage:81, left:'pow',   right:'pow'}
];
function pickComparePool(stage){
  let pool=COMPARE_TYPES.filter(t=>stage>=t.stage);
  // 71 关起不再出现加法（含 sum2 的类型全部排除）
  if(stage>=71) pool=pool.filter(t=>t.left!=='sum2'&&t.right!=='sum2');
  return pool;
}
function pickCompareType(stage){
  const pool=pickComparePool(stage);
  return pool[Math.floor(Math.random()*pool.length)];
}
// 双指数题的合法指数对：两边指数不同（x、y 顺序无所谓），且都能在 cap 内形成有效幂
function validExpPair(b1,b2){
  if(b1===b2) return false;                 // 禁止指数相同
  const mn=Math.min(b1,b2), mx=Math.max(b1,b2);
  if(mn<2) return false;
  return true;
}
// v5.3：双指数题 a^x ? b^y 的指数对分布（与是否保底触发无关，一律按此分布抽取）
// 40% → {2,3}；30% → {3,4}；其余 30% → 其它合法指数对
function pickExpPair(){
  const r=Math.random();
  if(r<0.40) return {x:2,y:3};
  if(r<0.70) return {x:3,y:4};
  const others=[{x:2,y:4},{x:2,y:5},{x:3,y:5},{x:4,y:5}];
  return others[Math.floor(Math.random()*others.length)];
}
// 指定指数对不可生成时（受 cap 限制）的回退顺序，优先保持已规定的高频对
const EXP_PAIR_FALLBACK=[{x:2,y:3},{x:3,y:4},{x:2,y:4},{x:2,y:5},{x:3,y:5},{x:4,y:5}];
// 两边都是「指数≥3」的幂题概率（按显示关卡）
function doubleExpProb(stage){
  if(stage>=121) return 0.35;
  if(stage>=101) return 0.30;
  if(stage>=91)  return 0.25;
  if(stage>=81)  return 0.20;
  return 0;
}

// 数值节点：普通整数 / 常数(π,e)
function intNode(v){ return {kind:'int', v:Math.round(v)}; }
function constNode(name){ return {kind:'const', name:name, v:(name==='π'?3.14:2.72)}; }
function nodeStr(n){ return n.kind==='int' ? String(n.v) : n.name; }
function nodeVal(n){ return n.v; }
function exprStr(e){
  if(!e.op) return nodeStr(e.a);
  const sym={'+':'+','*':'×','^':'^'}[e.op];
  return nodeStr(e.a)+' '+sym+' '+nodeStr(e.b);
}
function exprVal(e){
  if(!e.op) return nodeVal(e.a);
  if(e.op==='+') return nodeVal(e.a)+nodeVal(e.b);
  if(e.op==='*') return nodeVal(e.a)*nodeVal(e.b);
  if(e.op==='^') return Math.pow(nodeVal(e.a),nodeVal(e.b));
}

// 若某边是 prod2 且 51+（因数须≥10），把目标值调整为 10 的倍数，
// 保证 10×(V/10) 精确分解、不失真，从而维持比例区间。
function prodSafeValue(V,shape,stage){
  if(stage>=51 && shape==='prod2'){
    const v=Math.round(V/10)*10;
    return Math.max(100,v);
  }
  return Math.max(1,Math.round(V));
}

// 用普通整数 V 构造非指数运算表达式（single/sum2/prod2）
// 51 关起：非指数运算的操作数不允许出现一位数（<10）
function buildNonPow(shape,V,stage){
  V=Math.max(1,Math.round(V));
  const minOp=(stage>=51)?10:1;   // 操作数下限
  if(shape==='single') return {op:null, a:intNode(Math.max(V,minOp))};
  if(shape==='sum2'){
    // a+b=V，两个加数都 >= minOp
    if(V<2*minOp) V=2*minOp;
    const a=getRandomInt(minOp,Math.max(minOp,V-minOp));
    return {op:'+', a:intNode(a), b:intNode(V-a)};
  }
  if(shape==='prod2'){
    // a*b=V，两个因数都 >= minOp 且不允许为 1（因数下限至少 2）
    const minFac=Math.max(2,minOp);
    const divs=[];
    for(let i=1;i*i<=V;i++) if(V%i===0){
      const j=V/i;
      if(i>=minFac && j>=minFac){ divs.push(i); if(i!==j) divs.push(j); }
    }
    if(divs.length===0){
      // V 无法拆成两个>=minFac 的因数（如质数）：向下找最近的可分解整数
      let vv=V;
      for(let k=0;k<=200;k++){
        const cand=V-k;
        if(cand<minFac*minFac) break;
        for(let i=minFac;i*i<=cand;i++){
          if(cand%i===0 && cand/i>=minFac){ vv=cand; break; }
        }
        if(vv!==V) break;
      }
      if(vv===V){ // 极端兜底：用 minFac×minFac
        return {op:'*', a:intNode(minFac), b:intNode(minFac)};
      }
      const d=Math.floor(Math.random()*2)?minFac:(vv/minFac>=minFac?vv/minFac:minFac);
      return {op:'*', a:intNode(d), b:intNode(vv/d)};
    }
    const d=divs[Math.floor(Math.random()*divs.length)];
    return {op:'*', a:intNode(d), b:intNode(V/d)};
  }
  return {op:null, a:intNode(Math.max(V,minOp))};
}

// 生成幂候选列表（a^b ≤ cap，a≥2, b≥2）
function powCandidates(cap){
  const list=[];
  const aMax=Math.min(2000,Math.floor(Math.sqrt(cap))+2);
  for(let a=2;a<=aMax;a++){
    let v=a*a;
    if(v>cap) continue;
    for(let b=2;b<=40;b++){
      if(v>cap) break;
      list.push({a:a,b:b,v:v});
      v*=a;
    }
  }
  return list;
}
function powExpr(p){ return {op:'^', a:intNode(p.a), b:intNode(p.b)}; }

// 在 [lo,hi] 比例区间内，为大值 big 随机取一个合法整数小值
function pickSmall(big,lo,hi){
  const sMin=Math.ceil(big*lo-1e-9);
  const sMax=Math.floor(big*hi+1e-9);
  const upper=Math.min(sMax,big-1);
  if(upper<sMin || sMin<1) return null;
  return getRandomInt(sMin,upper);
}
// 在小值 small 已知时，反推合法整数大值（使 small/big ∈[lo,hi]，big∈[floor,cap]）
function pickBig(small,lo,hi,floor,cap){
  const bMin=Math.ceil(small/hi-1e-9);
  const bMax=Math.floor(small/lo+1e-9);
  const loB=Math.max(bMin,floor,small+1), hiB=Math.min(bMax,cap);
  if(hiB<loB) return null;
  return getRandomInt(loB,hiB);
}

// 若两边算式字符串完全相同，尝试让其中一边换一种等价构造；实在不行返回 false
function dedupeExpressions(core,type,stage){
  const ls=exprStr(core.leftExpr), rs=exprStr(core.rightExpr);
  if(ls!==rs) return true;
  // 幂 vs 幂：找同一值的不同幂表示
  if(type.left==='pow'&&type.right==='pow'){
    const lv=exprVal(core.leftExpr), rv=exprVal(core.rightExpr);
    if(Math.abs(lv-rv)<1e-9){
      const map={};
      powCandidates(Math.ceil(Math.max(lv,rv))+1).forEach(p=>{ (map[p.v]=map[p.v]||[]).push(p); });
      const reps=map[Math.round(lv)]||[];
      if(reps.length>=2){
        const i=reps.findIndex(r=>r.a===core.leftExpr.a.v&&r.b===core.leftExpr.b.v);
        const other=reps[(i+1)%reps.length];
        core.rightExpr=powExpr(other);
        return exprStr(core.leftExpr)!==exprStr(core.rightExpr);
      }
    }
    return false;
  }
  // 非幂：为右边重新取值构造一个不同写法的等价式（多试几种拆分/分解）
  for(let k=0;k<40;k++){
    const v=Math.round(exprVal(core.leftExpr));
    const alt=buildNonPow(type.right,v,stage);
    if(exprStr(alt)!==exprStr(core.leftExpr)){ core.rightExpr=alt; return true; }
  }
  return false;
}

// 构造一对表达式和答案（不含 π/e 注入）
// 采用「生成→按实际值校验→重试」架构，确保所有约束严格成立。
function buildCompareCore(stage,type,cap,floor,lo,hi,opts){
  opts=opts||{};
  const hasL=(type.left==='pow'), hasR=(type.right==='pow');
  const wantEqual=Math.random()<0.15;
  // opts.expPair: 两边都是幂时，指数对须满足 validExpPair（都>=3且不同，或 2和3）
  const list=hasL?powCandidates(cap):null;

  // 把目标值编码为指定形状；prod2 在 51+ 用 10 的倍数保证两因数都>=10 且精确
  function encode(shape,V){
    return buildNonPow(shape,prodSafeValue(V,shape,stage),stage);
  }
  // 校验一对表达式是否满足全部约束，返回 answer 或 null
  function validate(L,R,wantEq){
    if(exprStr(L)===exprStr(R)) return null;               // 两边不得雷同
    const lv=exprVal(L),rv=exprVal(R);
    // v8.3：用相对容差判等，避免大数（1e7+）下差 1~2 被误判为不等
    const eqTol=Math.max(1e-9,Math.max(Math.abs(lv),Math.abs(rv))*1e-12);
    if(wantEq){
      return Math.abs(lv-rv)<eqTol ? '=' : null;
    }
    if(Math.abs(lv-rv)<eqTol) return null;
    const big=Math.max(lv,rv),small=Math.min(lv,rv);
    if(big<floor-1e-6||big>cap+1e-6) return null;          // 大值范围
    const ratio=small/big;
    if(ratio<lo-1e-9||ratio>hi+1e-9) return null;          // 比例区间
    return lv>rv?'>':'<';
  }
  // 51+ 的非指数操作数>=10 校验
  function noSingleDigit(e){
    const arr=[];
    if(e.a.kind==='int')arr.push(e.a.v);
    if(e.b&&e.b.kind==='int')arr.push(e.b.v);
    return arr.every(v=>v>=10);
  }

  // ---------- 情形A：两边都不是幂 ----------
  if(!hasL && !hasR){
    for(let t=0;t<600;t++){
      let L,R,ans;
      if(wantEqual){
        const v=getRandomInt(floor,cap);
        L=encode(type.left,v); R=encode(type.right,v);
        ans=validate(L,R,true);
      }else{
        const big=getRandomInt(floor,cap);
        const small=pickSmall(big,lo,hi);
        if(small===null) continue;
        if(Math.random()<0.5){ L=encode(type.left,big); R=encode(type.right,small); }
        else{ L=encode(type.left,small); R=encode(type.right,big); }
        ans=validate(L,R,false);
      }
      if(ans===null) continue;
      if(stage>=51 && (!noSingleDigit(L)||!noSingleDigit(R))) continue;
      return {leftExpr:L,rightExpr:R,answer:ans};
    }
    // 兜底：按实际值校验答案（不同形状 encode 取整后未必严格相等）
    const v=getRandomInt(floor,cap);
    const L=encode(type.left,v), R=encode(type.right,v);
    const lv=exprVal(L), rv=exprVal(R);
    return {leftExpr:L,rightExpr:R,answer:Math.abs(lv-rv)<1e-9?'=':(lv>rv?'>':'<')};
  }

  // ---------- 情形B：幂 vs 普通（幂只在左） ----------
  if(hasL && !hasR){
    const bigsPool=list.filter(p=>p.v>=floor&&p.v<=cap);   // v8.3：兜底候选限定在量级范围内
    for(let t=0;t<600;t++){
      const p=list[Math.floor(Math.random()*list.length)];
      if(!p) break;
      let R,ans;
      if(wantEqual){
        if(p.v<floor||p.v>cap) continue;
        R=encode(type.right,p.v);
        ans=validate(powExpr(p),R,true);
      }else if((t&1)===0){
        // 幂为大值
        if(p.v<floor) continue;
        const small=pickSmall(p.v,lo,hi);
        if(small===null) continue;
        R=encode(type.right,small);
        ans=validate(powExpr(p),R,false);
      }else{
        // 幂为小值
        const big=pickBig(p.v,lo,hi,floor,cap);
        if(big===null) continue;
        R=encode(type.right,big);
        ans=validate(powExpr(p),R,false);
      }
      if(ans===null) continue;
      if(stage>=51 && !noSingleDigit(R)) continue;   // 幂侧不受一位数限制
      return {leftExpr:powExpr(p),rightExpr:R,answer:ans};
    }
    // v8.3 兜底：用范围内的幂（杜绝 list[0]=2² 送分题），答案按实际值重新校验
    // （prodSafeValue 会把普通侧取整到10倍数，与幂值可能差几，不能硬编码 '='）
    for(let k=0;k<60;k++){
      const p=bigsPool[Math.floor(Math.random()*bigsPool.length)];
      if(!p) break;
      const R=encode(type.right,p.v);
      const lv=exprVal(powExpr(p)), rv=exprVal(R);
      const ans=Math.abs(lv-rv)<Math.max(1,lv*1e-9) ? '=' : (lv>rv?'>':'<');
      if(ans!=='=' && (rv<floor||rv>cap)) continue;   // 普通侧也须在量级内
      return {leftExpr:powExpr(p),rightExpr:R,answer:ans};
    }
    const p=bigsPool[0]||{a:2,b:2,v:4};
    return {leftExpr:powExpr(p),rightExpr:encode(type.right,p.v),
            answer:exprVal(powExpr(p))>exprVal(encode(type.right,p.v))?'>':'<'};
  }

  // ---------- 情形C：幂 vs 幂（v5.3：严格按指定指数对，x、y 顺序无所谓） ----------
  // opts.expPair={x,y} 时，a^x 与 b^y 的指数对固定为 {x,y}（左右顺序随机）；
  // 只有当该对在当前 cap 下无法成题时，才依次回退到其它合法对。
  const wanted=(opts.expPair && typeof opts.expPair==='object') ? opts.expPair : null;
  const pairList=[];
  if(wanted) pairList.push(wanted);
  EXP_PAIR_FALLBACK.forEach(p=>{
    if(!pairList.some(q=>q.x===p.x&&q.y===p.y)) pairList.push(p);
  });
  const bigs=list.filter(p=>p.v>=floor&&p.v<=cap);

  // 等值题：只在指定指数对下寻找 a^x = b^y 的同值表示；找不到就改出不等题，绝不换指数对
  if(wantEqual){
    const eqPairs=wanted?[wanted]:pairList;
    const map={};
    list.forEach(p=>{ (map[p.v]=map[p.v]||[]).push(p); });
    const vals=Object.keys(map).map(Number).filter(v=>v>=floor&&v<=cap&&map[v].length>=2);
    for(const pair of eqPairs){
      for(const v of vals){
        const reps=map[v];
        const ga=reps.filter(p=>p.b===pair.x), gb=reps.filter(p=>p.b===pair.y);
        if(!ga.length||!gb.length) continue;
        const pA=ga[Math.floor(Math.random()*ga.length)], pB=gb[Math.floor(Math.random()*gb.length)];
        const flip=Math.random()<0.5;
        return {leftExpr:powExpr(flip?pB:pA),rightExpr:powExpr(flip?pA:pB),answer:'='};
      }
    }
    // 无合法等值表示 → 改出不等题（仍用指定指数对）
  }
  // 不等题：两边分别取自指定指数对的两组候选，再按实际值校验
  // v8.3：候选只在 [floor,cap] 范围内取（bigs），杜绝 2² 这类远低于 floor 的送分题
  const bigByB={};
  bigs.forEach(p=>{ (bigByB[p.b]=bigByB[p.b]||[]).push(p); });
  function buildForPair(pair,strict){
    const gA=bigByB[pair.x]||[], gB=bigByB[pair.y]||[];
    if(!gA.length||!gB.length) return null;
    for(let t=0;t<800;t++){
      const pA=gA[Math.floor(Math.random()*gA.length)];
      const pB=gB[Math.floor(Math.random()*gB.length)];
      const ans=validate(powExpr(pA),powExpr(pB),false);
      if(ans===null) continue;
      const flip=Math.random()<0.5;
      return {leftExpr:powExpr(flip?pB:pA),rightExpr:powExpr(flip?pA:pB),
              answer:flip?(ans==='>'?'<':(ans==='<'?'>':'=')):ans};
    }
    return null;
  }
  const genPairs=wanted?[wanted]:pairList;   // 强制双指数时优先用指定对，确保分布不被稀释
  for(const pair of genPairs){
    const r=buildForPair(pair,true);
    if(r) return r;
  }
  // v8.3 兜底1：指定指数对在 [floor,cap] 内无合法题时，按回退顺序换对（仍全部落在范围内）
  for(const pair of pairList){
    if(wanted && pair.x===wanted.x && pair.y===wanted.y) continue;
    const r=buildForPair(pair,false);
    if(r) return r;
  }
  // v8.3 兜底2：从全部范围内幂里挑比例最接近的一对（两边都≥floor，绝无 2² 送分题）
  if(bigs.length>=2){
    const sorted=bigs.slice().sort((a,b)=>a.v-b.v);
    let best=null,bestRatio=-1;
    for(let i=1;i<sorted.length;i++){
      const lo=sorted[i-1], hi=sorted[i];
      const ratio=lo.v/hi.v;
      if(ratio<0.4) continue;                 // 忽略悬殊配对（如 2² vs 大幂）
      if(ratio>bestRatio){ bestRatio=ratio; best=[lo,hi]; }
    }
    if(best){
      const [pA,pB]=best;
      const ans=pA.v>pB.v?'>':'<';
      const flip=Math.random()<0.5;
      return {leftExpr:powExpr(flip?pB:pA),rightExpr:powExpr(flip?pA:pB),answer:flip?(ans==='>'?'<':'>'):ans};
    }
  }
  // v8.3 极端兜底：范围内幂不足两个时，用范围内幂的底数+1 构造另一边（保证两边都在量级内）
  const p=bigs[bigs.length-1]||list[list.length-1]||{a:2,b:2,v:4};
  const altB=(p.b>=3)?(p.b===3?4:3):3;
  const other={a:p.a+1,b:altB};
  const ov=Math.pow(other.a,other.b);
  return {leftExpr:powExpr(p),rightExpr:powExpr(other),answer:p.v>ov?'>':(p.v<ov?'<':'=')};
}

// 101 关起：π/e 判定
// 关键：判定基于【显示关卡】(showStage)，而非被热身压缩过的内容关卡；
//       只有真正注入成功才清零保底计数，避免 pow-vs-pow 无处注入时"假注入"吃掉保底。
// 保底阈值 5：连续 5 题未出现，下一题必出现。基础出现率 20%。
function shouldInjectSpecial(showStage,canInject){
  if(showStage<101 || !canInject) return false;
  if(noSpecialCount>=5) return true;        // 保底：连续 5 题未出现 → 必出
  return Math.random()<0.2;                 // 基础 20%
}
// 该 core 是否存在「可补偿」位置：某个加式/乘式，可用 π/e 替换一个操作数并让同式另一操作数吸收缩放，
// 使该边总值保持在原量级（避免出现神秘无理数时两边差好几个数量级）。single 不可补偿，故不算 slot。
function hasSpecialSlot(core){
  const comp=e=>!!e && (e.op==='+'||e.op==='*');
  return comp(core.leftExpr)||comp(core.rightExpr);
}
// 补偿式注入：把某加式/乘式的一个操作数换成 π/e，同式另一操作数按比例补偿，
// 使该表达式的实际值基本不变 → 两边仍在同一量级、比例仍接近原区间。
function injectSpecial(core){
  const left=core.leftExpr, right=core.rightExpr;
  const slots=[];
  [left,right].forEach(e=>{
    if(e.op==='*'||e.op==='+'){ slots.push({e:e,key:'a'}); slots.push({e:e,key:'b'}); }
  });
  if(slots.length===0) return false;
  const slot=slots[Math.floor(Math.random()*slots.length)];
  const e=slot.e, otherKey=(slot.key==='a')?'b':'a';
  const targetV=exprVal(e);
  const constName=Math.random()<0.5?'π':'e';
  const cv=(constName==='π'?3.14:2.72);
  const otherV=Number(e[otherKey].v);
  let newOther;
  if(e.op==='*') newOther=targetV/cv;         // a*b=V ⇒ (V/π)×π ≈ V
  else newOther=targetV-cv;                   // a+b=V ⇒ (V-π)+π ≈ V
  if(!isFinite(newOther) || newOther<1) return false;
  const rounded=Math.round(newOther);
  // 补偿后需保证仍是整数、且 51+ 不产生一位数；否则放弃本次注入
  if(Math.abs(rounded-newOther)>Math.max(0.5,newOther*0.01)) return false;
  if(core.__stage>=51 && rounded<10) return false;
  e[otherKey]=intNode(rounded);
  e[slot.key]=constNode(constName);
  const lv=exprVal(left), rv=exprVal(right);
  core.answer=Math.abs(lv-rv)<1e-9?'=':(lv>rv?'>':'<');
  return true;
}

function isDoubleExpCore(core){
  return core.leftExpr.op==='^' && core.rightExpr.op==='^';
}
function generateCompare(contentStage,showStage){
  if(showStage===undefined) showStage=contentStage;
  const cap=compareCap(contentStage);
  const floor=Math.floor(0.6*cap);
  let [lo,hi]=compareRatio(contentStage);
  let type=pickCompareType(contentStage);
  let opts={};

  // ===== 双指数题（两边都是幂）=====
  // 出现概率 = 基础概率(doubleExpProb，不计保底) 或 连续3题未出必出。
  // v5.3：无论保底触发还是基础概率触发，指数对一律按 pickExpPair() 分布抽取
  //       （40% {2,3}、30% {3,4}、其余 30% 其它合法对），x/y 顺序无所谓。
  // 注意只有 81 关起才有 pow-vs-pow 题型，故保底/概率仅在 showStage>=81 启用。
  const deProb=doubleExpProb(showStage);
  const forceDoubleDebug=(typeof dbgForce!=='undefined' && dbgForce.double);
  let forceDouble=false;
  if(showStage>=81 || forceDoubleDebug){
    forceDouble = forceDoubleDebug || (noDoubleExpCount>=3) || Math.random()<deProb;
    if(forceDouble){
      type={left:'pow',right:'pow'};
      opts.expPair=pickExpPair();        // v5.3：固定本次的指数对（保底/概率同样适用）
      lo=Math.max(0.4,lo-0.05);          // 差距比例下限再放宽 5 个百分点
    }else{
      // 非双指数局：从类型池排除 pow/pow，避免自然出现抬高双指数题概率
      const pool=pickComparePool(contentStage).filter(t=>!(t.left==='pow'&&t.right==='pow'));
      type=pool[Math.floor(Math.random()*pool.length)];
    }
  }
  let core=buildCompareCore(contentStage,type,cap,floor,lo,hi,opts);
  core.__stage=contentStage;

  // v2.2.4 控制台：强制注入 π/e（仅非双指数且存在可补偿位置）
  if(forceDoubleDebug===false && typeof dbgForce!=='undefined' && dbgForce.special && hasSpecialSlot(core) && injectSpecial(core)){
    noSpecialCount=0;
  }

  // π/e：用显示关卡判定（基础20% / 保底5）。双指数题局两边都是幂、无注入位置，
  // 故不参与 π/e 判定（计数也不动），让两个保底各自独立、不互相抢占。
  if(showStage>=101 && !forceDouble){
    const wantInject=shouldInjectSpecial(showStage,true);
    if(wantInject && !hasSpecialSlot(core)){
      for(let k=0;k<40 && !hasSpecialSlot(core);k++){
        const t=pickCompareType(contentStage);
        core=buildCompareCore(contentStage,t,cap,floor,compareRatio(contentStage)[0],hi,{});
        core.__stage=contentStage;
      }
    }
    if(wantInject && hasSpecialSlot(core) && injectSpecial(core)){
      noSpecialCount=0;
    }else{
      noSpecialCount++;
    }
  }

  // 双指数题保底计数：按最终呈现的 core 统计（换题后以实际为准）
  if(showStage>=81){
    if(isDoubleExpCore(core)) noDoubleExpCount=0;
    else noDoubleExpCount++;
  }
  currentProblem=exprStr(core.leftExpr)+' ？ '+exprStr(core.rightExpr);
  currentAnswer=core.answer;
}

