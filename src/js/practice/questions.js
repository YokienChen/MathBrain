/* ================= 出题 ================= */
function generateProblemRaw(){
  // 热身期只改变"题目内容/难度标注"，关号、得分、特效仍按真实 currentStage
  // v2.2.0：先按难度倍率把显示关卡映射为内容关卡（×3/×10 放缓），再做热身压缩
  const ws=warmupStage(currentStage);
  // v2.5.0：方程两模式普通档压缩一次方程区段（1-120 显示关 → 1-60）
  const baseStage=(currentMode==='eq'||currentMode==='sys')?eqSysContentFromDisplay(ws):contentFromDisplay(ws);
  let dStage=baseStage;
  if(currentMode==='calc'){
    // v2.2.3：简单/普通在分区边界插入缓冲带，带内随机抽 A 或 B 区内容
    /* v4.5.5：热身期内不套缓冲带——缓冲带按原始显示关判定，会把热身题
       强制抽成边界两侧的高难内容（如简单 800 起步前十题全是 71-90 关乘法） */
    dStage=(ws===currentStage)?bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS):baseStage;
    // v2.2.4 控制台：强制加减 / 乘法题型
    if(typeof dbgForce!=='undefined' && dbgForce.kind==='add') dStage=Math.min(50,dStage);
    if(typeof dbgForce!=='undefined' && dbgForce.kind==='mul') dStage=Math.max(51,dStage);
    // v2.2.8：简单/普通按显示关卡注入小学乘法题型（控制台强制题型时不注入，保持判定纯粹）
    const elem=(typeof dbgForce==='undefined'||!dbgForce.kind)?tryElemCalc(currentStage):null;
    if(elem) genElemMul(elem);
    else if(dStage<=50) generateAddSub(dStage);
    else generateMul(dStage);
  }else if(currentMode==='eq'){
    // v2.3.0 解方程：内容关直接决定最高次与区间（不启用缓冲带）
    dStage=baseStage;
    generateEquationProblem(dStage);
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：内容关直接决定未知数个数与分区（不启用缓冲带）
    dStage=baseStage;
    generateSystemProblem(dStage);
  }else{
    // v2.2.3：缓冲带同时决定题目内容与 π/e、双指数门槛（困难模式不启用）
    dStage=(ws===currentStage)?bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS):baseStage;   // v4.5.5：热身期不套缓冲带
    generateCompare(dStage,dStage);
  }
  if(currentMode==='eq'){
    // v4.0.8：清掉排位战遗留答题框，否则会冒充本题答题框显示
    const rkbEl=document.getElementById('rkBoxes');
    if(rkbEl){ rkbEl.innerHTML=''; rkbEl.style.display='none'; }
    // v2.3.1：上标用 <sup> 渲染，避免 WebView 字体缺 ⁴ 字形
    problemText.className='problem';
    problemText.style.overflow='';
    problemText.innerHTML=eqSupHtml(currentProblem);
    if(inputDisplay) inputDisplay.style.display='none';
    const eb=document.getElementById('eqBoxes');
    if(eb) eb.style.display='flex';
    const sb=document.getElementById('sysBoxes');
    if(sb) sb.style.display='none';
    eqRenderBoxes();
  }else if(currentMode==='sys'){
    problemText.className='problem sys-problem';
    problemText.innerHTML=sysProblemHtml();
    if(inputDisplay) inputDisplay.style.display='none';
    const eb=document.getElementById('eqBoxes');
    if(eb) eb.style.display='none';
    const sb=document.getElementById('sysBoxes');
    if(sb) sb.style.display='flex';
    sysRenderBoxes();
  }else{
    problemText.className='problem';
    problemText.style.overflow='';
    if(inputDisplay) inputDisplay.style.display='';
    const eb=document.getElementById('eqBoxes');
    if(eb) eb.style.display='none';
    const sb=document.getElementById('sysBoxes');
    if(sb) sb.style.display='none';
  }
  if(currentMode==='compare'){
    // “？”渲染成半透明白色圆圈
    problemText.innerHTML=currentProblem.split(' ？ ').join('<span class="q-circle"></span>');
  }else if(currentMode==='eq'){
    problemText.innerHTML=eqSupHtml(currentProblem);   // v2.3.1 同上，防止覆盖回纯文本
  }else if(currentMode==='sys'){
    problemText.innerHTML=sysProblemHtml();            // v2.4.0 每行一个算式
  }else{
    problemText.textContent=currentProblem;
  }
  currentInput="";updateInputDisplay();
  if(currentMode==='sys') sysFitProblem();
  else fitProblemLine(problemText,12,currentMode==='eq');   // v2.3.1：解方程长式最小字号放不下时折行
  startTime=Date.now();
  updateDifficultyLabel(dStage);
}
/* v2.5.0：普通/困难模式禁止连续两题题干一模一样（简单模式保留原行为） */
let lastProblemText=null;
function generateProblem(){
  const dedupe=(currentDifficulty==='hard'||currentDifficulty==='normal');
  for(let i=0;i<24;i++){
    generateProblemRaw();
    if(!dedupe||currentProblem!==lastProblemText||i===23) break;
  }
  lastProblemText=currentProblem;
}

function generateAddSub(stage){
  const L=getAddLimit(stage);
  const isAdd=Math.random()<0.5;
  let a,b,op;
  if(stage<=20){
    a=getRandomInt(1,L);b=getRandomInt(1,L);
    if(isAdd){op='+';currentAnswer=BigInt(a+b);}
    else{
      op='−';
      if(a<b){const t=a;a=b;b=t;}
      currentAnswer=BigInt(a-b);
    }
  }else{
    if(isAdd){
      const big=getRandomInt(Math.floor(0.75*L)+1,L);
      const small=getRandomInt(Math.floor(0.4*L)+1,big);
      a=Math.random()<0.5?big:small;
      b=(a===big)?small:big;
      op='+';currentAnswer=BigInt(big+small);
    }else{
      const minuend=getRandomInt(Math.floor(0.75*L)+1,L);
      const subMax=Math.ceil(minuend*0.8)-1;
      const subtrahend=getRandomInt(Math.floor(0.2*L)+1,subMax);
      a=minuend;b=subtrahend;op='−';currentAnswer=BigInt(minuend-subtrahend);
    }
  }
  currentProblem=a+' '+op+' '+b;
}

function generateMul(stage){
  const range=getMulRange(stage);
  const a=getMulFactor(range.min,range.max);
  const b=getMulFactor(range.min,range.max);
  currentProblem=a+' × '+b;
  currentAnswer=BigInt(a)*BigInt(b);
}

/* ===== v2.2.8 小学乘法注入（仅简单/普通心算，按显示关卡窗口判定；困难不变） =====
   简单：71-150 可出一位×一位；131-440 可出一位×两位（两位因数≤(关-44)/4）；
         401-485 可出两位×两位（至少一个因数为 11/12/15，出现率≤25%）。
   普通：40-132 可出一位×两位（两位因数≤(关-13.2)/1.2）。
   通用：一位数因数不得为 1，两位数因数不得为 10。
   未指定出现率的题型按 50% 概率混入原内容。 */
// 一位×两位题里两位数因数的上限（显示关卡）
function elemCap1x2(disp){
  return currentDifficulty==='easy' ? Math.floor((disp-44)/4) : Math.floor((disp-13.2)/1.2);
}
// 命中小学题型则返回描述对象，否则返回 null（困难模式一律 null，走原规则）
function tryElemCalc(disp){
  if(currentDifficulty==='hard') return null;
  if(currentDifficulty==='easy'){
    if(disp>=401&&disp<=485&&Math.random()<0.25) return {k:'2x2s'};          // ≤25%
    if(disp>=131&&disp<=440&&Math.random()<0.5)  return {k:'1x2',cap:elemCap1x2(disp)};
    if(disp>=71&&disp<=150&&Math.random()<0.5)   return {k:'1x1'};
  }else if(currentDifficulty==='normal'){
    if(disp>=40&&disp<=132&&Math.random()<0.5)   return {k:'1x2',cap:elemCap1x2(disp)};
  }
  return null;
}
function genElemMul(el){
  if(el.k==='1x1'){
    const a=getRandomInt(2,9),b=getRandomInt(2,9);           // 一位数因数不得为 1
    currentProblem=a+' × '+b;
    currentAnswer=BigInt(a)*BigInt(b);
    return;
  }
  if(el.k==='1x2'){
    const a=getRandomInt(2,9);
    const hi=Math.min(99,Math.max(11,el.cap));               // 两位数因数不得为 10 → 11..cap
    const b=getRandomInt(11,hi);
    currentProblem=(Math.random()<0.5?a+' × '+b:b+' × '+a);
    currentAnswer=BigInt(a)*BigInt(b);
    return;
  }
  // 2x2s：两位×两位，至少一个因数为 11/12/15（出现率已在抽取时限制 ≤25%）
  const sp=[11,12,15][getRandomInt(0,2)];
  const b=getRandomInt(11,99);
  currentProblem=(Math.random()<0.5?sp+' × '+b:b+' × '+sp);
  currentAnswer=BigInt(sp)*BigInt(b);
}

