/* ================= v4.6.0 神仙试炼模块 ================= */
/* ============================================================
   v4.6.0 神仙试炼 —— 水枪勇士 vs 火炬
   每答对一题嗞一下，浇灭火炬；不死不扣血，只比分数高低。
   满分 1010000 = 每题标准分(1000000/题数) × 101%（<7 秒理论值）
   ============================================================ */
const Trial=(function(){
'use strict';
const DIFF_NAMES=['普通','困难','大师','地狱'];

/* ---------- 12 关配置：名字 / 各难度题数 / 生成器 / 运算量估值 ---------- */
const LEVELS=[
 {name:'乘云破雾',n:[10,15,20],   gen:'mulA',    ops:[3,7,13]},
 {name:'累土成台',n:[10,15,20],   gen:'add',     ops:[3.5,5.5,7.5]},
 {name:'一苇渡江',n:[10,15,20],   gen:'mulSmall',ops:[4,7,10]},
 {name:'薪火相传',n:[10,15,20,20],gen:'mulFire', ops:[4.5,8,13,17]},
 {name:'珠联璧合',n:[10,15,20],   gen:'mixed',   ops:[6,11,17]},
 {name:'开天辟地',n:[10,15,20,20],gen:'sqrt',    ops:[7,11,16,21]},
 {name:'天圆地方',n:[10,15,20],   gen:'sqdiff',  ops:[4.5,8.5,13]},
 {name:'并蒂莲开',n:[10,15,20],   gen:'eq2',     ops:[12,17,22]},
 {name:'三足鼎立',n:[10,15,20],   gen:'eq3',     ops:[15,20,25]},
 {name:'比翼双飞',n:[10,15,20],   gen:'sys2',    ops:[14,18,23]},
 {name:'三顾茅庐',n:[10,15,20],   gen:'sys3',    ops:[16,22,27]},
 {name:'两仪归元',n:[10,15,20,20],gen:'sys22',   ops:[24,31,42,55]}
];
/* 难度等级：按平均运算量全局升序稳定排序，序号即等级（第①关普通=1） */
const RANK=(function(){
  const arr=[];
  LEVELS.forEach((lv,i)=>lv.ops.forEach((op,d)=>arr.push({key:i+'_'+d,op:op,i:i,d:d})));
  arr.sort(function(a,b){ return a.op-b.op||a.i-b.i||a.d-b.d; });
  const rank={}; arr.forEach(function(e,idx){ rank[e.key]=idx+1; });
  return rank;
})();

/* ---------- 工具 ---------- */
function ri(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function pick(arr){ return arr[ri(0,arr.length-1)]; }
function nzDigits(len){           // 无 0 的 len 位数字串
  let s='';
  for(let i=0;i<len;i++) s+=ri(1,9);
  return s;
}
function numN(min,max){ return ri(min,max); }   // 普通随机数（首位自然非 0）
function fmtInt(n){ return n.replace(/^(-?)/,'$1').replace('-','−'); }

/* ---------- 计分：x=秒数+5×错误次数 → 比例（v4.6.4 新档位） ---------- */
function ratioOf(x){
  if(x<10) return 1.01;
  if(x<15) return 1+0.0001*Math.floor((15-x)/0.05);
  if(x<18) return 0.90;
  if(x<21) return 0.80;
  if(x<24) return 0.70;
  if(x<27) return 0.60;
  if(x<32) return 0.50;
  if(x<40) return 0.40;
  return 0.30;
}

/* ---------- 出题器 ---------- */
function genMulA(d){                                   // ① 乘云破雾
  let a,b;
  if(d===0){ a=ri(2,9); b=Number(nzDigits(2)); }
  else if(d===1){ do{ a=Number(nzDigits(2)); b=Number(nzDigits(2)); }while(a<31||b<31); }
  else { do{ a=Number(nzDigits(3)); b=Number(nzDigits(3)); }while(a>299||b>299); }
  return {kind:'num',html:a+' × '+b,ans:String(a*b)};
}
function genAdd(d){                                    // ② 累土成台
  const rng=[[100,999],[10000,99999],[1000000,9999999]][d];
  const a=numN(rng[0],rng[1]), b=numN(rng[0],rng[1]);
  return {kind:'num',html:a+' + '+b,ans:String(a+b)};
}
function genMulSmall(d){                               // ③ 一苇渡江
  const k=pick([2,3,4,5]);
  const rng=[[100,999],[10000,99999],[1000000,9999999]][d];
  const a=numN(rng[0],rng[1]);
  return {kind:'num',html:a+' × '+k,ans:String(a*k)};
}
function genMulFire(d){                                // ④ 薪火相传
  let a,b;
  if(d===0){ a=ri(2,9); b=Number(nzDigits(2)); }
  else if(d===1){ do{ a=Number(nzDigits(2)); b=Number(nzDigits(2)); }while(a<31||b<31); }
  else if(d===2){ a=Number(nzDigits(2)); b=Number(nzDigits(3)); }
  else { do{ a=Number(nzDigits(3)); b=Number(nzDigits(3)); }while(a>299||b>299); }
  const sa=String(a), sb=String(b);
  /* v4.6.3：提示改秘境式——枚举被遮位 0-9 的所有可能答案，只透露"答案某位是几"保证唯一，
     不再把另一个因数直接送出去 */
  for(let att=0;att<200;att++){
    const which=Math.random()<0.5?0:1;
    const s=which===0?sa:sb;
    const pos=ri(0,s.length-1);
    const miss=Number(s[pos]);
    const hinted=s.slice(0,pos)+'🔥'+s.slice(pos+1);
    const other=which===0?b:a;
    const pow=Math.pow(10,s.length-1-pos);
    const base=Number(s)-miss*pow;
    const cands=[];
    for(let dg=0;dg<=9;dg++) cands.push({ans:(base+dg*pow)*other});
    const hints=(typeof secretGreedHints==='function')?secretGreedHints(a*b,cands):null;
    if(hints){
      const txt='提示：'+hints.map(function(h,i){ return ['①','②','③','④'][i]+secretDigitName(h.p)+'位是'+h.v; }).join('　');
      return {kind:'num',html:which===0?hinted+' × '+b:a+' × '+hinted,ans:String(a*b),hint:txt};
    }
  }
  /* 兜底（几乎不会走到）：透露答案最高位 */
  const which=Math.random()<0.5?0:1;
  const s=which===0?sa:sb;
  const pos=ri(0,s.length-1);
  const hinted=s.slice(0,pos)+'🔥'+s.slice(pos+1);
  return {kind:'num',html:which===0?hinted+' × '+b:a+' × '+hinted,
    ans:String(a*b),hint:'提示：答案的最高位是'+String(a*b)[0]};
}
function genMixed(d){                                  // ⑤ 珠联璧合
  let a,b,c;
  if(d===0){ a=ri(2,9); b=numN(10,99); c=numN(100,999); }
  else if(d===1){ a=numN(31,99); b=numN(31,99); c=numN(1000,9999); }
  else { a=numN(100,999); b=numN(10,99); c=numN(10000,99999); }
  return {kind:'num',html:a+' × '+b+' + '+c,ans:String(a*b+c)};
}
function genSqrt(d){                                   // ⑥ 开天辟地
  const rng=[[26,49],[61,119],[121,316]][d===3?2:d];
  const a=ri(rng[0],rng[1]);
  const n=a*a;
  if(d===3){
    const head=String(Math.floor(n/100));
    return {kind:'num',html:'√'+head+'🔥🔥',ans:String(a)};
  }
  return {kind:'num',html:'√'+n,ans:String(a)};
}
function genSqdiff(d){                                 // ⑦ 天圆地方（平方差）
  let m,dd,a,b;
  if(d===0){ m=10*ri(2,9); dd=2; }
  else if(d===1){ m=100*ri(1,9); dd=2*ri(3,19); }
  else { m=500*ri(3,19); dd=2*ri(11,29); }
  a=m-dd/2; b=m+dd/2;
  if(a<10||b>9999){ m=d===2?5000:300; a=m-dd/2; b=m+dd/2; }
  return {kind:'num',html:a+' × '+b,ans:String(a*b)};
}
function genEq2(d){                                    // ⑧ 并蒂莲开（一元二次）
  const s=d===0?ri(51,70):(d===1?ri(71,90):ri(91,100));
  for(let t=0;t<50;t++){
    generateEquation(s);
    if(eqCoeffs.length===3&&eqRoots.length>0&&!eqRoots.some(function(r){return r===0;}))
      return {kind:'eq',html:eqFormat(eqCoeffs),n:2,roots:eqRoots.slice(),mult:JSON.parse(JSON.stringify(eqRootMult))};
  }
  return {kind:'eq',html:'x² − 5x + 6 = 0',n:2,roots:[2,3],mult:{'2':1,'3':1}};
}
function genEq3(d){                                    // ⑨ 三足鼎立（一元三次）
  const s=d===0?ri(101,110):(d===1?ri(111,130):ri(131,150));
  for(let t=0;t<80;t++){
    generateEquation(s);
    if(eqCoeffs.length===4&&eqRoots.length>0&&!eqRoots.some(function(r){return r===0;}))
      return {kind:'eq',html:eqFormat(eqCoeffs),n:3,roots:eqRoots.slice(),mult:JSON.parse(JSON.stringify(eqRootMult))};
  }
  return {kind:'eq',html:'x³ − 6x² + 11x − 6 = 0',n:3,roots:[1,2,3],mult:{'1':1,'2':1,'3':1}};
}
function genSys2(d){                                   // ⑩ 比翼双飞（二元一次）
  const s=d===0?ri(51,70):(d===1?ri(71,90):ri(91,100));
  generateSystemProblem(s);
  return {kind:'sys',html:sysLines.map(function(l){return '<span class="sys-line">'+l+'</span>';}).join(''),sol:sysSol.slice(),n:sysN};
}
function genSys3(d){                                   // ⑪ 三顾茅庐（三元一次）
  if(d===0){
    try{
      const q=Ranked.qSys3();
      if(q&&q.n===3) return {kind:'sys',html:q.html,sol:q.ans.map(Number),n:3};
    }catch(e){}
  }
  const s=d===0?ri(101,120):(d===1?ri(101,120):ri(121,140));
  generateSystemProblem(s);
  return {kind:'sys',html:sysLines.map(function(l){return '<span class="sys-line">'+l+'</span>';}).join(''),sol:sysSol.slice(),n:sysN};
}
function fmtQuadRow(a,b,c){                            // ax²+bxy+cy²
  let s='';
  const seg=function(co,v1,v2){
    if(co===0) return '';
    const neg=co<0, ab=Math.abs(co);
    let body=(ab===1?'':ab)+(v2!==undefined?(v1+'·'+v2):v1);
    return (s===''?(neg?'−':''):(neg?' − ':' + '))+body;
  };
  s+=seg(a,'x²'); s+=seg(b,'xy'); s+=seg(c,'y²');
  if(s==='') s='0';
  return s;
}
function fmtLinRow(e,f){
  let s='';
  if(e!==0) s+=(Math.abs(e)===1?(e<0?'−':''):e)+'x';
  if(f!==0) s+=(s===''?(f<0?'−':Math.abs(f)===1?'':f):(f<0?' − ':' + ')+(Math.abs(f)===1?'':Math.abs(f)))+'y';
  return s||'0';
}
function genSys22(d){                                  // ⑫ 两仪归元（二元二次）
  const C=d===0?6:(d===1?8:20);
  const R=d===0?3:(d===1?5:10);
  /* v4.6.6：地狱难度改构造式出题——旧纯随机几乎凑不出"恰 2 公共解"（实测 69% 落固定兜底题、
     偶现两行一模一样）。构造：两方程之差 D=L_a·L_b（两条过原点直线），
     Q₁=L_b·(M−L_a)、Q₂=L_b·M → 公共解仅在 L_a 上，且 L_a 方向分量 >R/2 保证范围内恰 ±P 一对 */
  if(d===3){
    const LB=[[1,1],[1,-1],[2,1],[1,2],[3,1],[1,3],[2,-1],[1,-2],[3,-1],[1,-3]];
    const g0=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){const t=a%b;a=b;b=t;}return a;};
    for(let att=0;att<800;att++){
      const pa=ri(6,10)*(Math.random()<0.5?1:-1);
      const qa=ri(6,10)*(Math.random()<0.5?1:-1);
      if(g0(pa,qa)!==1) continue;                      // L_a 本原方向 (qa,−pa)，分量>R/2 → 范围内仅 ±P
      const ls=pick(LB), r=ls[0], s=ls[1];
      if(qa*r===pa*s) continue;                        // L_b 与 L_a 不共线
      const m1=ri(-3,3), m2=ri(-3,3);
      if(m1===0&&m2===0) continue;
      const A2=[r*m1, r*m2+s*m1, s*m2];                // Q₂ = L_b·M
      const A1=[r*(m1-pa), r*(m2-qa)+s*(m1-pa), s*(m2-qa)]; // Q₁ = L_b·(M−L_a)
      const mx=Math.max.apply(null,A1.concat(A2).map(Math.abs));
      if(mx>28) continue;
      /* 全格点验证：公共非零解恰 2 个（旧版只查隐含直线，全格点可能多解，不公平） */
      const pts=[];
      for(let x=-R;x<=R;x++){
        if(x===0) continue;
        for(let y=-R;y<=R;y++){
          if(y===0) continue;
          const v1=A1[0]*x*x+A1[1]*x*y+A1[2]*y*y;
          const v2=A2[0]*x*x+A2[1]*x*y+A2[2]*y*y;
          if(v1===v2&&v1!==0) pts.push([x,y,v1]);
        }
      }
      if(pts.length!==2) continue;
      const html='<span class="sys-line">'+fmtQuadRow(A2[0],A2[1],A2[2])+' = '+pts[0][2]+'</span>'
                +'<span class="sys-line">'+fmtQuadRow(A1[0],A1[1],A1[2])+' = '+pts[0][2]+'</span>';
      return {kind:'sys22',html:html,pairs:[[pts[0][0],pts[0][1]],[pts[1][0],pts[1][1]]]};
    }
  }
  for(let att=0;att<6000;att++){
    let e,f;
    if(d===0){ e=1; f=pick([-1,-2]); }
    else { e=ri(-C,C); f=ri(-C,C); if(e===0&&f===0) continue; }
    const g=ri(-2*C,2*C);
    const row2=[ri(-C,C),ri(-C,C),ri(-C,C)];
    if(row2[0]===0&&row2[1]===0&&row2[2]===0) continue;
    const row1=(d===3)?[ri(-C,C),ri(-C,C),ri(-C,C)]:null;
    if(d===3&&row1[0]===0&&row1[1]===0&&row1[2]===0) continue;
    const A1=d===3?row1:row2, A2=row2;
    const pts=[];
    for(let x=-R;x<=R;x++){
      if(x===0) continue;
      const v=g-e*x;
      if(v%f!==0) continue;
      const y=v/f;
      if(y===0||y<-R||y>R) continue;
      const v1=A1[0]*x*x+A1[1]*x*y+A1[2]*y*y;
      const v2=A2[0]*x*x+A2[1]*x*y+A2[2]*y*y;
      if(v1===v2&&v1!==0) pts.push([x,y,v1]);
    }
    if(pts.length!==2) continue;
    const pairs=[[pts[0][0],pts[0][1]],[pts[1][0],pts[1][1]]];
    const l1=(d===3)?fmtQuadRow(A1[0],A1[1],A1[2])+' = '+pts[0][2]:fmtLinRow(e,f)+' = '+g;
    const html='<span class="sys-line">'+fmtQuadRow(row2[0],row2[1],row2[2])+' = '+pts[0][2]+'</span>'
              +'<span class="sys-line">'+l1+'</span>';
    return {kind:'sys22',html:html,pairs:pairs};
  }
  return {kind:'sys22',html:'<span class="sys-line">x² − y² = −3</span><span class="sys-line">x − y = −1</span>',pairs:[[1,2],[2,3]]};
}
const GENS={mulA:genMulA,add:genAdd,mulSmall:genMulSmall,mulFire:genMulFire,mixed:genMixed,
            sqrt:genSqrt,sqdiff:genSqdiff,eq2:genEq2,eq3:genEq3,sys2:genSys2,sys3:genSys3,sys22:genSys22};

/* ---------- 状态 ---------- */
let state=null;
let timerInt=null;
const BEST_KEY=function(i,d){ return i+'_'+d; };

function loadV7Safe(){ try{ return loadV7(); }catch(e){ return {}; } }
function bestOf(i,d){
  const v7=loadV7Safe();
  return (v7.trial&&v7.trial.best&&v7.trial.best[BEST_KEY(i,d)])||0;
}
function doneOf(i,d){
  const v7=loadV7Safe();
  return !!(v7.trial&&v7.trial.done&&v7.trial.done[BEST_KEY(i,d)]);
}
function saveBest(i,d,score,first){
  const v7=loadV7Safe();
  v7.trial=v7.trial||{best:{},done:{}};
  v7.trial.best=v7.trial.best||{}; v7.trial.done=v7.trial.done||{};
  const k=BEST_KEY(i,d);
  if(score>(v7.trial.best[k]||0)) v7.trial.best[k]=score;
  if(first) v7.trial.done[k]=true;
  saveV7(v7);
}
function scoreClass(s){
  if(s>=1010000) return 't6-rainbow';
  if(s>=1000000) return 't6-gold';
  if(s>=900000) return 't6-purple';
  if(s>=700000) return 't6-blue';
  return '';
}

/* ---------- 选关页 ---------- */
function open(){
  hideAllScreens('trialSelectScreen');
  renderGrid();
}
function hideAllScreens(showId){
  ['startScreen','gameScreen','resultScreen','secretScreen','secretSelectScreen','rankedHome','trialSelectScreen','trialGameScreen'].forEach(function(id){
    const el=document.getElementById(id);
    if(el) el.style.display=(id===showId)?'flex':'none';
  });
}
function renderGrid(){
  const grid=document.getElementById('trialGrid');
  if(!grid) return;
  let html='';
  LEVELS.forEach(function(lv,i){
    html+='<div class="t6-card"><div class="t6-card-name">'+lv.name+'</div><div class="t6-card-diffs">';
    lv.ops.forEach(function(op,d){
      const best=bestOf(i,d);
      const cls=scoreClass(best);
      const bestTxt=best>0?best.toLocaleString('en-US'):'—';
      html+='<button class="t6-diff'+(d===3?' t6-hell':'')+'" data-i="'+i+'" data-d="'+d+'">'
        +'<span class="t6-diff-name">'+DIFF_NAMES[d]+'</span>'
        +'<span class="t6-diff-n">'+lv.n[d]+'题 · 等级'+RANK[BEST_KEY(i,d)]+'</span>'
        +'<span class="t6-diff-best '+cls+'">'+bestTxt+'</span></button>';
    });
    html+='</div></div>';
  });
  grid.innerHTML=html;
  grid.querySelectorAll('.t6-diff').forEach(function(btn){
    btn.addEventListener('click',function(){
      start(Number(btn.dataset.i),Number(btn.dataset.d));
    });
  });
}

/* ---------- 试炼流程 ---------- */
function start(i,d){
  const lv=LEVELS[i];
  state={i:i,d:d,total:lv.n[d],qIdx:-1,errs:0,qStart:0,score:0,rem:0,torch:lv.n[d],q:null,
         first:!doneOf(i,d),level:RANK[BEST_KEY(i,d)],answers:[],sel:0};
  hideAllScreens('trialGameScreen');
  document.getElementById('trialTitle').textContent=lv.name+' · '+DIFF_NAMES[d];
  document.getElementById('trialScore').textContent='0';
  document.getElementById('trialResultPanel').style.display='none';
  const torch=document.getElementById('t6Flame');
  torch.classList.remove('t6-out');
  try{ if(typeof V430!=='undefined'&&V430.startRun) V430.startRun(); }catch(e){}
  try{ if(typeof AudioSys!=='undefined') AudioSys.music('trial'); }catch(e){}   // v4.6.4：试炼 BGM
  catWave('出发！水枪已装满～');
  next();
}
function next(){
  const lv=LEVELS[state.i];
  state.qIdx++;
  state.errs=0;
  const d=Math.min(state.d,lv.ops.length-1);
  state.q=GENS[lv.gen](state.d);
  document.getElementById('trialProblemText').innerHTML=state.q.html;
  const hint=document.getElementById('trialHint');
  hint.textContent=state.q.hint||'';
  hint.style.display=state.q.hint?'block':'none';
  buildInputs();
  updateTorch();
  state.qStart=performance.now();
  if(timerInt) clearInterval(timerInt);
  timerInt=setInterval(function(){
    if(!state||!state.qStart) return;
    const el=(performance.now()-state.qStart)/1000;
    document.getElementById('trialTimer').textContent=el.toFixed(1)+'s';
  },100);
}
function buildInputs(){
  const box=document.getElementById('trialInputs');
  const q=state.q;
  let n=1,na=false,neg=true,labels=null;
  if(q.kind==='eq'){ n=q.n; na=true; }
  else if(q.kind==='sys'){ n=q.sol.length; }
  else if(q.kind==='sys22'){ n=4; labels=['x₁','y₁','x₂','y₂']; }
  state.answers=new Array(n).fill('');
  state.sel=0;
  let html='';
  for(let i=0;i<n;i++){
    html+='<div class="t6-input-wrap"><span class="t6-input-label">'+(labels?labels[i]:(n>1?(i+1):''))+'</span>'
      +'<input class="t6-input" id="t6In'+i+'" data-idx="'+i+'" readonly placeholder="'+(na?'数/N/A':'')+'"></div>';
  }
  box.innerHTML=html;
  box.style.display=n>1?'flex':'flex';
  box.querySelectorAll('.t6-input').forEach(function(inp){
    inp.addEventListener('click',function(){ state.sel=Number(inp.dataset.idx); paintInputs(); });
  });
  const kb=document.getElementById('trialKb');
  /* v4.6.4：键盘改成其它模式的通用样式（.keyboard 4 列大按键：灰键+红删除+绿提交） */
  kb.className='keyboard'+(na?' keyboard-eq':' keyboard-sys');
  let keys;
  if(na){
    keys=[['1'],['2'],['3'],['−','neg'],['4'],['5'],['6'],['N/A','na'],
          ['7'],['8'],['9'],['删除','del'],['0'],['提交','ok']];
  }else{
    keys=[['1'],['2'],['3'],['−','neg'],['4'],['5'],['6'],['删除','del'],
          ['7'],['8'],['9'],['提交','ok'],['0']];
  }
  kb.innerHTML=keys.map(function(k){
    const c=k[1]==='ok'?' key-submit':(k[1]==='del'?' key-del':(k[1]==='na'?' key-na':(k[1]==='neg'?' key-neg':'')));
    return '<button class="key'+c+'" data-k="'+k[0]+'">'+k[0]+'</button>';
  }).join('');
  kb.querySelectorAll('.key').forEach(function(btn){
    btn.addEventListener('click',function(){
      const k=btn.dataset.k;
      if(k==='提交') submit();
      else if(k==='删除') pressKey('⌫');
      else pressKey(k);
    });
  });
  paintInputs();
}
function paintInputs(){
  document.querySelectorAll('#trialInputs .t6-input').forEach(function(inp,i){
    inp.value=state.answers[i]||'';
    inp.classList.toggle('t6-sel',i===state.sel);
  });
}
function pressKey(k){
  if(!state) return;
  const n=state.answers.length;
  if(k==='⌫'){ state.answers[state.sel]=state.answers[state.sel].slice(0,-1); }
  else if(k==='N/A'){ state.answers[state.sel]='N/A'; if(state.sel<n-1) state.sel++; }
  else if(k==='确定'){ submit(); return; }
  else if(k==='−'){                                 // v4.6.6：负号键——只允许在开头，存 ASCII '-'（判定正则要求）
    const cur=state.answers[state.sel];
    if(cur==='N/A') state.answers[state.sel]='-';
    else if(cur.charAt(0)==='-') state.answers[state.sel]=cur.slice(1);
    else state.answers[state.sel]='-'+cur;
  }
  else {                                            // v4.6.6：数字不再自动跳框——多位数可连续输入，点框切换
    if(state.answers[state.sel]==='N/A') state.answers[state.sel]='';
    state.answers[state.sel]+=k;
  }
  paintInputs();
}
function submit(){
  if(!state||state.qIdx<0) return;
  const q=state.q;
  let ok=false;
  if(q.kind==='num'){
    ok=state.answers[0]===q.ans;
  }else if(q.kind==='eq'){
    /* 复刻练习模式 eq 判定：重根 N/A 占位，按多重集比对 */
    const nums=[];
    let bad=false;
    for(const v of state.answers){
      if(v==='N/A') continue;
      if(!/^-?\d+$/.test(v)){ bad=true; break; }
      nums.push(parseInt(v,10));
    }
    if(!bad){
      const cnt={};
      nums.forEach(function(v){ cnt[v]=(cnt[v]||0)+1; });
      const roots=q.roots, mult=q.mult;
      const totalMult=Object.keys(mult).reduce(function(s,k2){ return s+mult[k2]; },0);
      if(nums.length!==totalMult){ bad=true; }
      else{
        const rc={};
        roots.forEach(function(r){ rc[r]=(rc[r]||0)+1; });
        Object.keys(cnt).forEach(function(v){
          if(!rc[v]||cnt[v]>rc[v]) bad=true;
        });
        Object.keys(rc).forEach(function(r){
          if((cnt[r]||0)!==rc[r]) bad=true;
        });
      }
    }
    ok=!bad;
  }else if(q.kind==='sys'){
    ok=state.answers.every(function(v,i){ return /^-?\d+$/.test(v)&&parseInt(v,10)===q.sol[i]; });
  }else if(q.kind==='sys22'){
    const got=[];
    for(let i=0;i<4;i+=2){
      const x=state.answers[i], y=state.answers[i+1];
      if(!/^-?\d+$/.test(x)||!/^-?\d+$/.test(y)){ ok=false; break; }
      got.push([parseInt(x,10),parseInt(y,10)]);
    }
    if(got.length===2){
      const match=function(p,q2){ return (p[0]===q2[0]&&p[1]===q2[1])||(p[0]===q2[1]&&p[1]===q2[0]); };
      ok=(match(got[0],q.pairs[0])&&match(got[1],q.pairs[1]))||(match(got[0],q.pairs[1])&&match(got[1],q.pairs[0]));
    }
  }
  if(ok) hit(); else wrong();
}
function wrong(){
  state.errs++;
  try{ if(typeof AudioSys!=='undefined') AudioSys.sfx('wrong'); }catch(e){}     // v4.6.4：答错音效
  const box=document.getElementById('trialProblemBox');
  box.classList.add('t6-shake');
  setTimeout(function(){ box.classList.remove('t6-shake'); },350);
  catWave(pick(['哎呀不对～','再想想！','火炬在偷笑呢','稳住，能行！']));
}
function hit(){
  const elapsed=(performance.now()-state.qStart)/1000;
  const x=elapsed+5*state.errs;
  const r=ratioOf(x);
  /* v4.6.5：小数余量累计——15 题全 101% 时每题 67333.33 舍入丢分导致总分 1009995，
     现把每题小数余量带到下一题，全部答满时总分恰为 1010000 */
  const base=1000000/state.total;
  const exact=base*r+(state.rem||0);
  const gain=Math.round(exact);
  state.rem=exact-gain;
  state.score+=gain;
  state.torch--;
  document.getElementById('trialScore').textContent=state.score.toLocaleString('en-US');
  try{ if(typeof V430!=='undefined'&&V430.onCorrect) V430.onCorrect({gain:gain,streak:1,elapsed:elapsed}); }catch(e){}
  try{ countQuestion(); }catch(e){}
  try{ if(typeof AudioSys!=='undefined') AudioSys.sfx('star'); }catch(e){}      // v4.6.4：答对音效
  waterFx();
  updateTorch();
  if(state.torch<=0){ finish(); return; }
  catWave(pick(['嗞～浇灭它！','好准！','火焰变小啦','水枪真棒！']));
  next();
}
function updateTorch(){
  const fill=document.getElementById('t6TorchFill');
  if(fill) fill.style.width=(state.torch/state.total*100)+'%';
}
function waterFx(){
  const stage=document.getElementById('trialStage');
  if(!stage) return;
  const sr=stage.getBoundingClientRect();
  /* v4.6.4：起点=勇士枪口，终点=火炬火苗中心——水珠真正喷到🔥上 */
  const hero=stage.querySelector('.t6-hero svg')||stage.querySelector('.t6-hero');
  let x0=sr.width*0.17, y0=sr.height-80;
  if(hero){
    const hr=hero.getBoundingClientRect();
    x0=hr.left-sr.left+hr.width*0.93;
    y0=hr.top-sr.top+hr.height*0.38;
  }
  const torch=document.getElementById('t6TorchSvg');
  let tx=sr.width*0.86, ty=sr.height*0.34;
  if(torch){
    const tr=torch.getBoundingClientRect();
    tx=tr.left-sr.left+tr.width*0.50;
    ty=tr.top-sr.top+tr.height*0.26;
  }
  const dx=tx-x0, dy=ty-y0;
  for(let i=0;i<12;i++){
    const w=document.createElement('span');
    w.className='t6-water';
    w.style.left=x0+'px';
    w.style.top=y0+'px';
    w.style.animationDelay=(i*28)+'ms';
    w.style.setProperty('--dx',dx.toFixed(0)+'px');
    w.style.setProperty('--dy',dy.toFixed(0)+'px');
    w.style.setProperty('--arc',(26+Math.random()*26)+'px');
    stage.appendChild(w);
    setTimeout(function(){ w.remove(); },760);
  }
  const torchEl=document.getElementById('t6TorchSvg');
  if(torchEl){ torchEl.classList.add('t6-hit'); setTimeout(function(){ torchEl.classList.remove('t6-hit'); },300); }
}
function catWave(msg){
  const b=document.getElementById('trialCatBubble');
  if(!b) return;
  b.textContent=msg;
  b.classList.add('show');
  clearTimeout(b._t);
  b._t=setTimeout(function(){ b.classList.remove('show'); },2200);
}

/* ---------- 结算 ---------- */
function finish(){
  if(timerInt){ clearInterval(timerInt); timerInt=null; }
  try{ if(typeof AudioSys!=='undefined') AudioSys.music(''); }catch(e){}        // v4.6.4：结束停 BGM
  const flame=document.getElementById('t6Flame');
  if(flame) flame.classList.add('t6-out');
  const i=state.i, d=state.d, score=state.score;
  const first=state.first, level=state.level;
  const gold=Math.round(level*20*(first?1.5:1));
  saveBest(i,d,score,first);
  const ultimate=score>=1010000, brilliant=score>=1000000;
  setTimeout(function(){
    const panel=document.getElementById('trialResultPanel');
    document.getElementById('t6ResScore').textContent=score.toLocaleString('en-US');
    document.getElementById('t6ResScore').className='t6-res-score '+scoreClass(score);
    document.getElementById('t6ResBest').textContent='该难度最高分：'+Math.max(score,bestOf(i,d)).toLocaleString('en-US')
      +(score>=bestOf(i,d)?'（新纪录！）':'');
    document.getElementById('t6ResGold').textContent='难度等级 '+level+' · 金币 +'+gold+(first?'（初次完成 ×1.5）':'');
    addCoins(gold);
    panel.style.display='flex';
    const fx=document.getElementById('trialFx');
    fx.className=ultimate?'t6-fx t6-ult':(brilliant?'t6-fx t6-bri':'t6-fx');
    if(brilliant||ultimate){
      for(let i2=0;i2<(ultimate?60:30);i2++){
        const p=document.createElement('span');
        p.className=ultimate?'t6-spark t6-spark-u':'t6-spark';
        p.style.left=(Math.random()*100)+'%';
        p.style.animationDelay=(Math.random()*800)+'ms';
        fx.appendChild(p);
        setTimeout(function(sel){ return function(){ sel.remove(); }; }(p),2000);
      }
    }
    /* v4.6.5：高光卡片等特效（火花最长 1.6s+800ms 延迟）播完后再弹 */
    const cardDelay=(brilliant||ultimate)?2600:0;
    setTimeout(function(){ try{ if(typeof V430!=='undefined'&&V430.makeCard) V430.makeCard(); }catch(e){} },cardDelay);
    catWave(ultimate?'神仙下凡也不过如此！':'试炼完成，火炬熄灭啦～');
  },1400);
}
function backHome(){
  if(timerInt){ clearInterval(timerInt); timerInt=null; }
  state=null;
  try{ if(typeof AudioSys!=='undefined') AudioSys.music(''); }catch(e){}        // v4.6.4：退出停 BGM
  hideAllScreens('trialSelectScreen');
  renderGrid();
}
function backStart(){
  if(timerInt){ clearInterval(timerInt); timerInt=null; }
  state=null;
  try{ if(typeof AudioSys!=='undefined') AudioSys.music(''); }catch(e){}        // v4.6.4：退出停 BGM
  hideAllScreens('startScreen');
}

/* ---------- 初始化 ---------- */
function init(){
  const entry=document.getElementById('modeTrial');
  if(entry) entry.addEventListener('click',open);
  const back=document.getElementById('trialBackBtn');
  if(back) back.addEventListener('click',backStart);   // v4.6.1 修复：选关页返回→主菜单
  const back2=document.getElementById('trialHomeBtn');
  if(back2) back2.addEventListener('click',backHome);
  const again=document.getElementById('t6AgainBtn');
  if(again) again.addEventListener('click',function(){
    document.getElementById('trialResultPanel').style.display='none';
    if(state) start(state.i,state.d);
  });
  const back3=document.getElementById('t6SelectBtn');
  if(back3) back3.addEventListener('click',function(){
    document.getElementById('trialResultPanel').style.display='none';
    backHome();
  });
  const cat=document.getElementById('trialCat');
  if(cat) cat.addEventListener('click',function(){
    cat.classList.remove('v430-cat-shake');
    void cat.offsetWidth;
    cat.classList.add('v430-cat-shake');
    try{ if(typeof AudioSys!=='undefined') AudioSys.sfx('click'); }catch(e){}
    setTimeout(function(){ cat.classList.remove('v430-cat-shake'); },500);
  });
}

return {open:open,start:start,ratioOf:ratioOf,RANK:RANK,LEVELS:LEVELS,GENS:GENS,
        bestOf:bestOf,doneOf:doneOf,scoreClass:scoreClass,init:init,
        _gen:function(i,d){ return GENS[LEVELS[i].gen](d); },
        _state:function(){ return state; }};
})();
window.Trial=Trial;
Trial.init();   // v4.6.1 修复：神仙试炼入口/返回/结算按钮绑定（此前漏调导致入口点不进去）


