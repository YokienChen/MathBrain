/* ================================================================
   v2.4.0 方程组模式（n 元一次方程组；整数解、唯一解）
   困难内容关 1-50:1 元 / 51-100:2 元 / 101-150:3 元 … 每 50 关 +1（上限 26）；
   每 50 关内分 5 区各 10 关，答案范围逐区收紧。
   首未知数不得仅凭 n-1(n≤3) / n-2(n≥4) 个算式解出：
   模素数求 A⁻¹ 第一行，若每一项都非 0，则任意删去相应行都解不出 x。
   ================================================================ */
const SYS_VARS=['x','y','z','w'].concat('abcdefghijklmnopqrstuvwxyz'.split('').filter(c=>c!=='x'&&c!=='y'&&c!=='z'&&c!=='w'));
let sysVars=[];        // 本题未知数名（x,y,z,w,a,… 最多 26）
let sysN=1;            // 未知数 / 算式个数
let sysSol=[];         // 整数解
let sysMat=[];         // 系数矩阵（每行一个算式）
let sysRhs=[];         // 常数项
let sysLines=[];       // 算式字符串（每行一条）
let sysInputs=[];      // 答题框内容
let sysSel=0;          // 当前选中框

function sysConfig(s){
  const n=Math.min(26,Math.max(1,Math.floor((s-1)/50)+1));
  const zone=Math.min(4,Math.max(0,Math.floor(((s-1)%50)/10)));
  // v2.4.1：一元第 5 区（困难 41-50 关）改成二元过渡题：kx=m + ax+by=c，两解均在 ±10
  if(n===1 && zone===4) return {n:2,zone:zone,max:10,small:0,special:true};
  // v2.4.1：二元 / 三元的前两区额外收紧答案范围，避免与前后区断层过大
  if(n===2 && zone<=1) return {n:n,zone:zone,max:[4,8][zone],small:0};
  if(n===3 && zone<=1) return {n:n,zone:zone,max:[5,10][zone],small:0};
  return {n:n,zone:zone,max:[8,12,20,30,40][zone],small:[0,0,15,20,25][zone]};
}
function sysGenSolution(cfg){
  const a=[];
  for(let i=0;i<cfg.n;i++) a.push(getRandomInt(-cfg.max,cfg.max));
  if(cfg.small>0){
    const need=Math.ceil(cfg.n/2);                 // 一半答案落在较小范围
    const idx=[];
    for(let i=0;i<cfg.n;i++) if(Math.abs(a[i])>cfg.small) idx.push(i);
    for(let i=idx.length-1;i>0;i--){ const j=getRandomInt(0,i); const t=idx[i]; idx[i]=idx[j]; idx[j]=t; }
    let k=0;
    const smallCnt=()=>a.filter(v=>Math.abs(v)<=cfg.small).length;
    while(k<idx.length && smallCnt()<need) a[idx[k++]]=getRandomInt(-cfg.small,cfg.small);
  }
  return a;
}
const SYS_P=1000003;   // 素数；乘积 < 2^53，Number 运算精确
function sysModPow(a,e,p){
  let r=1,x=a%p;
  while(e>0){ if(e%2===1) r=(r*x)%p; x=(x*x)%p; e=Math.floor(e/2); }
  return r;
}
// A⁻¹ 第一行每项都非 0 ⇒ 删任意一行/两行后 x 都不唯一确定（同时保证 A 可逆）
function sysInvRowNonzero(M){
  const n=M.length,p=SYS_P,a=[];
  for(let i=0;i<n;i++){
    const row=new Array(n+1);
    for(let j=0;j<n;j++){ let v=M[j][i]%p; if(v<0)v+=p; row[j]=v; }
    row[n]=(i===0?1:0);
    a.push(row);
  }
  for(let col=0;col<n;col++){
    let piv=-1;
    for(let r=col;r<n;r++) if(a[r][col]!==0){ piv=r; break; }
    if(piv<0) return false;
    if(piv!==col){ const t=a[piv]; a[piv]=a[col]; a[col]=t; }
    const inv=sysModPow(a[col][col],p-2,p);
    for(let j=col;j<=n;j++) a[col][j]=(a[col][j]*inv)%p;
    for(let r=0;r<n;r++){
      if(r===col||a[r][col]===0) continue;
      const f=a[r][col];
      for(let j=col;j<=n;j++){ let v=(a[r][j]-f*a[col][j])%p; if(v<0)v+=p; a[r][j]=v; }
    }
  }
  for(let i=0;i<n;i++) if(a[i][n]===0) return false;
  return true;
}
function sysGenMatrix(n,cfg){
  const zone=(cfg&&cfg.zone)||0;
  // v2.4.1 一元第 5 区过渡题：kx=m + ax+by=c；首式直接给 x，跳过“不可少算式”约束
  if(cfg&&cfg.special){
    for(let t=0;t<200;t++){
      const k=getRandomInt(1,3);
      const a=getRandomInt(1,3)*(Math.random()<0.5?-1:1);
      const b=getRandomInt(1,3)*(Math.random()<0.5?-1:1);
      if(k!==0 && b!==0) return [[k,0],[a,b]];
    }
    return [[1,0],[1,1]];
  }
  for(let t=0;t<1200;t++){
    const M=[];
    for(let i=0;i<n;i++){
      const row=[]; let nz=0;
      for(let j=0;j<n;j++){
        // v2.4.1：第 1、2、3 区 x 系数必须为正
        const v=(j===0&&zone<=2)?getRandomInt(1,3):getRandomInt(-3,3);
        row.push(v); if(v!==0) nz++;
      }
      if(n===1){ row[0]=getRandomInt(1,3); }
      else if(nz<2){
        const zeros=[]; for(let j=0;j<n;j++) if(row[j]===0) zeros.push(j);
        while(nz<2 && zeros.length){
          const j=zeros.splice(getRandomInt(0,zeros.length-1),1)[0];
          row[j]=getRandomInt(1,3)*(Math.random()<0.5?-1:1); nz++;
        }
      }
      M.push(row);
    }
    // v2.4.1 第 1 区：存在某个未知数在所有式子中系数都为 1
    if(zone===0){
      const j=getRandomInt(0,n-1);
      for(let i=0;i<n;i++) M[i][j]=1;
    }
    // v2.4.1 第 1、2 区：x 系数为正且至少有一项系数为 1
    if(zone<=1){ const i=getRandomInt(0,n-1); M[i][0]=1; }
    if(sysInvRowNonzero(M)) return M;
  }
  // v2.4.1 前三区兜底：x 列全 1、首行全 1、其余行对角 −1（每行≥2 非零项且 A⁻¹ 首行全非零）
  if(zone<=2){
    const M=[];
    for(let i=0;i<n;i++){
      const row=new Array(n).fill(0);
      row[0]=1;
      if(i===0) row.fill(1);
      else row[i]=-1;
      M.push(row);
    }
    return M;
  }
  // 兜底：首行全 1、其余行仅对角 −1 ⇒ A⁻¹ 第一行为全 1，满足条件且必有唯一解
  const M=[];
  for(let i=0;i<n;i++){
    const row=new Array(n).fill(0);
    if(i===0) row.fill(1);
    else row[i]=-1;
    M.push(row);
  }
  return M;
}
function sysFormatEq(a,b){
  const parts=[];
  for(let i=0;i<a.length;i++){
    const c=a[i];
    if(!c) continue;
    const v=Math.abs(c), body=(v===1?'':String(v))+SYS_VARS[i];
    parts.push((parts.length===0?(c<0?'−':''):(c<0?' − ':' + '))+body);
  }
  if(!parts.length) parts.push('0');
  return parts.join('')+' = '+(b<0?'−'+Math.abs(b):String(b));
}
function generateSystemProblem(s){
  const cfg=sysConfig(s);
  sysN=cfg.n;
  sysVars=SYS_VARS.slice(0,sysN);
  sysSol=sysGenSolution(cfg);
  sysMat=sysGenMatrix(sysN,cfg);
  sysRhs=sysMat.map(row=>row.reduce((sum,c,i)=>sum+c*sysSol[i],0));
  sysLines=sysMat.map((row,i)=>sysFormatEq(row,sysRhs[i]));
  currentProblem=sysLines.join('\n');
  currentAnswer=sysSol.join(',');   // 占位：判题走 sysSol
  sysInputs=new Array(sysN).fill('');
  sysSel=0;
}
function sysProblemHtml(){ return sysLines.map(l=>'<span class="sys-line">'+l+'</span>').join(''); }
let _sysMeasureCtx=null;
function sysFitProblem(){
  const el=problemText;
  if(!el||!sysLines.length) return;
  el.style.fontSize='';
  const box=el.parentElement, cs=getComputedStyle(box);
  const padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
  const avail=Math.max(60,(box.clientWidth||360)-padX-8);
  const base=Math.min(parseFloat(getComputedStyle(el).fontSize)||28,42,Math.max(9,Math.floor(200/sysN)));
  let maxW=0;
  try{
    if(!_sysMeasureCtx) _sysMeasureCtx=document.createElement('canvas').getContext('2d');
    _sysMeasureCtx.font='bold '+base+'px "Courier New",monospace';
    sysLines.forEach(l=>{ const w=_sysMeasureCtx.measureText(l).width; if(w>maxW) maxW=w; });
  }catch(e){ maxW=Math.max.apply(null,sysLines.map(l=>l.length))*base*0.6; }
  el.style.overflow='visible';
  el.style.whiteSpace='normal';
  if(maxW>avail){
    const scaled=Math.floor(base*avail/maxW);
    el.style.fontSize=Math.max(9,scaled)+'px';
    if(scaled<9) el.querySelectorAll('.sys-line').forEach(n=>{ n.style.whiteSpace='normal'; });
  }
}

// v8.7：长文案按框宽 0.7 倍缩放字号（用 canvas 测量基准字号下的文本宽度）
let _diffMeasureCtx=null;
function fitDiffLabel(text){
  const el=difficultyText, box=el.parentElement;
  if(!box) return;
  el.style.fontSize='';
  try{
    if(!_diffMeasureCtx) _diffMeasureCtx=document.createElement('canvas').getContext('2d');
    const ctx=_diffMeasureCtx;
    const cs=getComputedStyle(box);
    const padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
    const avail=(box.clientWidth||360)-padX;
    const target=avail*0.7;                 // 整行字约占框长度 0.7 倍
    const base=17.6;                        // 1.1rem 基准字号
    ctx.font='bold '+base+'px sans-serif';
    const bw=ctx.measureText(text).width;
    if(bw>target) el.style.fontSize=Math.max(9,Math.floor(base*target/bw))+'px';
  }catch(e){}
}
/* v2.1.0：所有算式强制单行——按可用宽度自动缩放字号（再长也只缩小、不折行） */
// v2.3.1：allowWrap=true 时（解方程长式），压到最小字号仍放不下就允许折行；
// 项与项之间才有空格，word-break:keep-all 保证“系数+未知数+上标”不会被拆开
function fitProblemLine(el,minPx,allowWrap){
  if(!el||!el.parentElement) return;
  const box=el.parentElement;
  el.style.whiteSpace='nowrap';
  el.style.fontSize='';
  const cs=getComputedStyle(box);
  const padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
  const avail=Math.max(60,(box.clientWidth||360)-padX-6);
  const base=parseFloat(getComputedStyle(el).fontSize)||28;
  const w=el.scrollWidth||0;
  if(w<=avail) return;
  const scaled=Math.floor(base*avail/w);
  if(!allowWrap||scaled>=(minPx||10)){
    el.style.fontSize=Math.max(minPx||10,scaled)+'px';
    return;
  }
  // 最小字号仍溢出 → 放弃单行，按最小字号折行显示
  el.style.whiteSpace='normal';
  el.style.wordBreak='keep-all';
  el.style.overflowWrap='normal';
  el.style.fontSize=(minPx||10)+'px';
}
function fitAllProblems(){
  if(currentMode==='sys') sysFitProblem();
  else fitProblemLine(problemText,12,currentMode==='eq');
  if(typeof sec!=='undefined'&&sec&&sec.problem) fitProblemLine(sec.problem,10);
  if(typeof ultProblemEl!=='undefined'&&ultProblemEl) fitProblemLine(ultProblemEl,10);
}
window.addEventListener('resize',fitAllProblems);
function updateDifficultyLabel(stage){
  let text,color='',cls='',fit=false;
  // v1.1.0：比大小仍按 101/131/161/191/221 起档；心算改为 101/121/141/161/181 起档
  const late=currentMode==='compare'?[130,160,190,220]:[120,140,160,180];
  if(stage<=30){ text='简单';color='#4caf50'; }
  else if(stage<=50){ text='中等';color='#ff9800'; }
  else if(stage<=100){ text='困难';color='#ff5722'; }
  else if(stage<=late[0]){ text='未知';cls='diff-lv1'; }                                  // 深红
  else if(stage<=late[1]){ text='布豪，前面是死域！快逃！！';cls='diff-lv2';fit=true; }      // 紫/深红 0.5s 更替
  else if(stage<=late[2]){ text='那道火花是岩浆，不是家！快回头！！';cls='diff-lv3';fit=true; }// 紫/深红 0.4s 更替+闪烁
  else if(stage<=late[3]){ text='不要作死！！！';cls='diff-lv4'; }                          // 紫/深红 0.35s 更替+强闪
  else{ text='莫非……您正是炎魔本魔？';cls='diff-lv5'; }                                // 紫色微弱荧光
  difficultyText.className='difficulty-indicator'+(cls?' '+cls:'');
  difficultyText.textContent=text;
  // 清除旧 inline 覆盖，避免盖过 class 动画/颜色
  difficultyText.style.color='';difficultyText.style.textShadow='';
  difficultyText.style.letterSpacing='';difficultyText.style.fontSize='';
  if(stage<=100) difficultyText.style.color=color;
  if(fit) fitDiffLabel(text);
}

