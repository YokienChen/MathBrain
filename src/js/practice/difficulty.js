/* ================= 历史记录与起点（按模式 + 难度分开） =================
   v2.2.0：困难沿用旧 key（兼容老存档），普通/简单各用独立 key；
   起点 = 该难度近 10 次最高值 - 起点回退（困难50 / 普通100 / 简单200）；
   勾选“从头开始”则固定从 1 关起且不做热身压缩。                      */
function histKey(mode,diff){
  const d=diff||currentDifficulty||'hard';
  return d==='hard'?HISTORY_KEY+'_'+mode:HISTORY_KEY+'_'+mode+'_'+d;
}
/* v3.1.4：个人最高分（按模式 + 难度分开，沿用原生 key-value 存储） */
const BEST_SCORE_KEY='mathbrain_best_score_v1';
function bestScoreKey(mode,diff){
  return (mode||currentMode||'calc')+'_'+(diff||currentDifficulty||'hard');
}
function loadBestScores(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(BEST_SCORE_KEY);
    if(!raw) raw=localStorage.getItem(BEST_SCORE_KEY);
    const o=raw?JSON.parse(raw):{};
    return (o&&typeof o==='object'&&!Array.isArray(o))?o:{};
  }catch(e){ return {}; }
}
function bestScoreOf(mode,diff){
  const v=loadBestScores()[bestScoreKey(mode,diff)];
  return Math.max(0,Math.round(Number(v)||0));
}
function saveBestScore(mode,diff,val){
  const v=Math.max(0,Math.round(Number(val)||0));
  const o=loadBestScores();
  o[bestScoreKey(mode,diff)]=v;
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(BEST_SCORE_KEY,s); }catch(e){}
  try{ localStorage.setItem(BEST_SCORE_KEY,s); }catch(e){}
}
function loadHistory(mode,diff){
  try{
    // APK 内优先用原生存储（file:// 下更可靠），浏览器预览回退到 localStorage
    if(window.AndroidStore && window.AndroidStore.getHistory){
      const raw=window.AndroidStore.getHistory(histKey(mode,diff));
      const arr=raw?JSON.parse(raw):[];
      return Array.isArray(arr)?arr:[];
    }
    const raw=localStorage.getItem(histKey(mode,diff));
    const arr=raw?JSON.parse(raw):[];
    return Array.isArray(arr)?arr:[];
  }catch(e){return [];}
}
function saveHistory(mode,arr,diff){
  const s=JSON.stringify(arr);
  try{ if(window.AndroidStore && window.AndroidStore.setHistory){ window.AndroidStore.setHistory(histKey(mode,diff),s); } }catch(e){}
  try{ localStorage.setItem(histKey(mode,diff),s); }catch(e){}
}
function recordStage(){
  const hist=loadHistory(currentMode,currentDifficulty);
  hist.push(currentStage);              // 本局到达的关卡
  while(hist.length>HISTORY_SIZE) hist.shift();
  saveHistory(currentMode,hist,currentDifficulty);
}
function computeStartStage(mode,diff,fromStart){
  if(fromStart) return 1;               // v2.2.0 从头开始：不继承、不定制热身
  const d=diff||currentDifficulty||'hard';
  const hist=loadHistory(mode,d);
  if(hist.length===0) return 1;
  const best=Math.max.apply(null,hist);
  const off=(DIFF_CFG[d]||DIFF_CFG.hard).startOffset;
  return Math.max(1,best-off);
}
// 已过关卡按"0错、0秒"满分累计：得分公式 a*b*c，b=streak+20，c=5（0秒）
function skippedScore(fromStage){
  let s=0;
  for(let i=1;i<fromStage;i++){
    s+=Math.ceil(i*(i+20)*5);
  }
  return s;
}
// v2.2.0 关卡映射：显示关卡 N → 内容关卡 ceil(N/factor)
// 困难 factor=1（原版），普通=3（困难第x关内容落在普通3x-2~3x关），简单=10（三位数相乘约1000关后）
function difficultyCfg(){ return DIFF_CFG[currentDifficulty]||DIFF_CFG.hard; }
function contentFromDisplay(stage){ return Math.max(1,Math.ceil(stage/difficultyCfg().factor)); }
// v2.5.0：普通难度的两种方程模式，一元一次段（内容 1-40）压缩到显示 1-60，其后顺位前移
function eqSysContentFromDisplay(stage){
  if(currentDifficulty!=='normal') return contentFromDisplay(stage);
  const s=Math.max(1,stage);
  if(s<=60) return Math.max(1,Math.ceil(s*2/3));
  return 40+Math.ceil((s-60)/3);
}
// 特殊题(π/e、双指数)出现门槛按内容关卡判定，避免简单模式显示关101就出π
function specialFromDisplay(stage){ return contentFromDisplay(stage); }
// 热身：本局前 warmup 关按 起点+warmup-1 关等分缩放；从头开始时完全跳过
function warmupStage(stage){
  const cfg=difficultyCfg();
  if(fromStartRun) return stage;
  const T=startStage+cfg.warmup-1;
  const idx=stage-startStage;
  if(idx>=0 && idx<cfg.warmup){
    return Math.max(1,Math.floor(T*(idx+1)/cfg.warmup));
  }
  return stage;
}

/* ===== v2.2.3 缓冲带（仅简单 / 普通模式） =====
   相邻难度分区 A、B 之间插入缓冲地带：
   覆盖关数 = (A区面积 + B区面积) × 0.15，以原分割线为中心；
   带内每道题独立 50% 抽 A 区或 B 区的内容关卡，不做交替。
   困难模式 factor=1，完全不启用。                              */
function buildBandEnds(early,step,until){
  const ends=early.slice();
  for(let e=ends[ends.length-1]+step;e<=until;e+=step) ends.push(e);
  return ends;
}
// 心算：加减/乘法的分区边界（内容关卡）；151 起每 50 关一档
const CALC_BAND_ENDS=buildBandEnds([5,10,20,30,40,50,60,70,80,90,100,110,120,130,140,150],50,5000);
// 比大小：容量/比例/题型解锁边界（内容关卡）；219 起每 50 关一档
const COMPARE_BAND_ENDS=buildBandEnds([5,10,20,30,40,50,60,70,80,90,99,129,159,189,219],50,5000);
// 返回本题实际用于出题的「内容关卡」：落在缓冲带内时随机取 A 或 B 区关卡
function bandBufferStage(displayStage,contentStage,ends){
  if(currentDifficulty==='hard') return contentStage;
  const factor=difficultyCfg().factor;
  for(let i=0;i<ends.length-1;i++){
    const aFrom=i===0?1:ends[i-1]+1, aTo=ends[i];
    const bFrom=aTo+1, bTo=ends[i+1];
    const aW=(aTo-aFrom+1)*factor, bW=(bTo-bFrom+1)*factor;
    const total=Math.round((aW+bW)*0.15);
    if(total<1) continue;
    const boundary=aTo*factor;
    const lo=boundary+1-Math.ceil(total/2);
    const hi=boundary+Math.floor(total/2);
    if(displayStage>=lo && displayStage<=hi){
      if(typeof dbgForce!=='undefined'){
        if(dbgForce.side==='A') return getRandomInt(aFrom,aTo);
        if(dbgForce.side==='B') return getRandomInt(bFrom,bTo);
      }
      return Math.random()<0.5 ? getRandomInt(aFrom,aTo) : getRandomInt(bFrom,bTo);
    }
  }
  return contentStage;
}

