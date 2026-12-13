/* ================= v1.1.0 防外挂 Guard ================= */
// 设计原则：稳健确认——单一可疑信号不归零，需多信号累积达阈值才判定，
// 避免正常切后台/慢设备被误杀。所有桥接调用都 try/catch，浏览器环境下自动降级。
const Guard=(function(){
  const G = (typeof window!=='undefined'&&window.AndroidGuard)?window.AndroidGuard:null;
  const hasNative = !!(G && G.consumeAway);
  const BACK_MULT = 4;                 // 后台/分屏扣血 4 倍
  let lastHidden=0;                    // 本页记录的最近一次隐藏时刻
  let awaySettled=true;                // 本次离开是否已结算（防重复补扣）
  const suspect={};                    // 可疑信号计数：{signal:count}
  let lastSampleTs=0;

  function now(){ return (typeof performance!=='undefined'&&performance.now)?Date.now():Date.now(); }
  function bridge(fn,args,def){
    if(!hasNative) return def;
    try{ return G[fn].apply(G,args||[]); }catch(e){ return def; }
  }
  // 当前是否处于"需要扣血"的游戏进行态
  function inBattle(){
    if(typeof ultState!=='undefined'&&ultState&&ultState.active&&!ultState.paused) return true;
    return !!(gameActive) || !!(typeof secretState!=='undefined'&&secretState&&secretState.active&&!secretState.paused);
  }
  // 上报心跳：模式 + 每秒基础扣血速率（供进程被杀后重启补扣）
  function heartbeat(){
    if(!hasNative||!inBattle()) return;
    let mode='',rate=0;
    if(typeof ultState!=='undefined'&&ultState&&ultState.active){
      mode='ultimate';
      rate=ultCurrentDps(ultState);                          // v2.0.0：按赛季技能后的真实掉血速率
    }else if(typeof secretState!=='undefined'&&secretState&&secretState.active){
      mode='secret';
      const raw=5*(1+(secretState.lines?secretState.lines.bonus.dmg/100:0));
      rate=Math.max(0,raw-(secretState.burnReduction||0));   // 每秒灼烧点数
    }else if(gameActive){
      mode='compare'; rate=(1/3)*4;                          // 普通模式每0.25s扣1/3 → 4/3 每秒
    }
    bridge('heartbeat',[mode,rate],null);
  }
  // 分屏倍率：分屏中返回4，否则1
  function splitMult(){
    const split=bridge('isSplit',[],false);
    return split?BACK_MULT:1;
  }
  // 生命归零（稳健判定后调用）：普通模式或秘境分别收尾
  function zeroLife(reason){
    if(typeof ultState!=='undefined'&&ultState&&ultState.active){
      ultState.hp=0;
      ultRender();
      ultFinish();
    }else if(typeof secretState!=='undefined'&&secretState&&secretState.active){
      if(secretState.paused) return;                         // v2.2.7：暂停期间不判定死亡
      if(secretState.steadfastActive) return;                // 不屈期间不因检测强制结束（避免与规则冲突）
      secretState.playerHP=0;
      secretUpdateHP();
      secretFinish(false);
    }else if(gameActive){
      life=0;
      if(typeof lifeFill!=='undefined'&&lifeFill) lifeFill.style.width='0%';
      if(typeof lifeValue!=='undefined'&&lifeValue) lifeValue.textContent='0%';
      endGame();
    }
    try{ bridge('clearActive',[],null); }catch(e){}
    if(typeof console!=='undefined'&&console.warn) console.warn('[Guard] 生命归零：'+reason);
  }
  // 补扣：按离开时长 × 每秒速率 × 4 扣血
  function applyAway(awayMs,mode,rate){
    if(!inBattle()) return;
    const sec=awayMs/1000;
    if(sec<=0) return;
    if(typeof ultState!=='undefined'&&ultState&&ultState.active){
      const s=ultState;
      const dps=5*(1+ultEnemyBonus(s.stage)/100);
      s.hp=Math.max(0,s.hp-dps*BACK_MULT*sec);
      ultRender();
      if(s.hp<=0) ultFinish();
    }else if(mode==='secret'||(typeof secretState!=='undefined'&&secretState&&secretState.active)){
      const s=secretState;
      if(s.paused) return;                                   // v2.2.7：暂停期间不补扣
      if(s.steadfastActive) return;
      const raw=5*(1+(s.lines?s.lines.bonus.dmg/100:0));
      const dps=Math.max(0,raw-(s.burnReduction||0));
      s.playerHP=Math.max(0,s.playerHP-dps*BACK_MULT*sec);
      secretUpdateHP();
      if(s.playerHP<=0&&!triggerSteadfast()) secretFinish(false);
    }else{
      life=Math.max(0,life-(1/3)*4*BACK_MULT*sec);           // 每秒(1/3)*4，再×4倍
      if(typeof lifeFill!=='undefined'&&lifeFill) lifeFill.style.width=(life/MAX_LIFE*100)+'%';
      if(typeof lifeValue!=='undefined'&&lifeValue) lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
      if(life<=0) endGame();
    }
  }
  // 结算离开：仍在页面时由 onResume/visible 触发
  function settleAway(){
    if(!hasNative||awaySettled) return;
    awaySettled=true;
    const away=bridge('consumeAway',[],0);
    if(away>400){                                            // >0.4秒才算有效离开，避免切屏抖动
      const st=JSON.parse(bridge('escapeState',[],'{"active":false,"mode":"","rate":0}')||'{}');
      applyAway(away,st.mode,st.rate);
    }
    bridge('clearAway',[],null);
    heartbeat();
  }
  // 进程被杀后重启：JS 全新加载，用桥接里残留的 active/mode/rate + hiddenAt 补扣
  function settleAfterKill(){
    if(!hasNative) return;
    try{
      const st=JSON.parse(bridge('escapeState',[],'{"active":false}')||'{}');
      if(!st.active) return;
      const away=bridge('consumeAway',[],0);
      if(away>1000) applyAway(away,st.mode,st.rate);          // 重启场景阈值放宽到1秒
      bridge('clearActive',[],null);
    }catch(e){}
  }
  // 标记隐藏
  function markHidden(){
    lastHidden=Date.now();
    awaySettled=false;
    bridge('markHidden',[],null);
  }
  // ---- 稳健外挂检测 ----
  function addSignal(s){ suspect[s]=(suspect[s]||0)+1; }
  function detectCheat(){
    const t=Date.now();
    const gap=lastSampleTs?t-lastSampleTs:1000;
    lastSampleTs=t;
    if(!inBattle()) return;                                   // 不在游戏中不采样
    // 信号1：数值越界（生命超过上限 / NaN / 负数但仍在战斗）
    if(typeof life!=='undefined'&&(!isFinite(life)||life>MAX_LIFE+0.5)) addSignal('lifeRange');
    if(typeof secretState!=='undefined'&&secretState&&secretState.active){
      if(!isFinite(secretState.playerHP)||secretState.playerHP>(secretState.maxHP||1000)+0.5) addSignal('hpRange');
    }
    if(typeof ultState!=='undefined'&&ultState&&ultState.active){
      if(!isFinite(ultState.hp)||ultState.hp>ultMaxLife(ultState)+0.5) addSignal('hpRange');
    }
    // 信号2：调试器连接（逆向/内置脚本常用）
    if(bridge('isDebugger',[],false)) addSignal('debugger');
    // 信号3：核心扣血/判题函数被改写（外挂注入常篡改这些函数）
    try{
      const dl=String(decreaseLife).replace(/\s+/g,'');
      const ca=String(checkAnswer).replace(/\s+/g,'');
      if(!dl.includes('life')||!ca.includes('correct')) addSignal('fnTamper');
    }catch(e){ addSignal('fnTamper'); }
    // 信号4：定时器频率异常（检测调用被高频触发，说明 setInterval 可能被劫持）
    if(gap>0&&gap<200) addSignal('tickFast');
    // 稳健确认：两类不同信号各出现≥2次，或任一信号≥4次 → 归零
    const kinds=Object.keys(suspect).filter(k=>suspect[k]>=2);
    const anyHeavy=Object.keys(suspect).some(k=>suspect[k]>=4);
    if(kinds.length>=2||anyHeavy){
      zeroLife('多信号确认 '+kinds.join('+')+(anyHeavy?'/高频':''));
      Object.keys(suspect).forEach(k=>delete suspect[k]);
    }
  }
  // 页面可见性监听（浏览器 + WebView 均有效；对测试桩缺失 API 做防御）
  function on(ev,fn,target){
    try{ if(target&&typeof target.addEventListener==='function') target.addEventListener(ev,fn); }catch(e){}
  }
  function bindLifecycle(){
    on('visibilitychange',function(){ if(document.hidden) markHidden(); else settleAway(); },document);
    on('pagehide',markHidden,window);
    on('pageshow',function(){ settleAway(); },window);
    on('focus',function(){ settleAway(); },window);
    try{ if(typeof window!=='undefined') window.__guardOnResume=function(){ settleAway(); }; }catch(e){}
  }
  function safeInterval(fn,ms){
    try{ if(typeof setInterval==='function') return setInterval(fn,ms); }catch(e){}
    return null;
  }
  function init(){
    bindLifecycle();
    settleAfterKill();                                        // 进程被杀重启补扣
    if(hasNative) safeInterval(heartbeat,1000);               // 每秒心跳
    safeInterval(detectCheat,1000);                           // 每秒采样检测
  }
  function onGameEnd(){
    bridge('clearActive',[],null);
    bridge('clearAway',[],null);
    awaySettled=true;
  }
  return {init:init,splitMult:splitMult,zeroLife:zeroLife,
          inBattle:inBattle,markHidden:markHidden,settleAway:settleAway,
          hasNative:hasNative,applyAway:applyAway,onGameEnd:onGameEnd};
})();

