/* ==========================================================================
   v4.3.0 流量密码前端引擎
   ========================================================================== */
/* ==========================================================================
   v4.3.0 流量密码前端引擎
   只做视觉/信息/分享，不改任何题目生成、判题、奖杯算法。
   ========================================================================== */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let level=2, raf=0, lastFrame=0, hidden=false;
  let canvas=null, ctx=null, W=0, H=0, dpr=1, stars=[], t0=0;
  let fxLayer=null;

  const run={start:0,mode:'',correct:0,wrong:0,combo:0,maxCombo:0,fastest:Infinity,finished:false};
  const ranked={start:0,legend:false,correct:0,wrong:0,combo:0,maxCombo:0,fastest:Infinity,finished:false};
  let lastResult=null;

  const PALETTES=[
    [[86,60,190],[28,42,120],[10,14,38]],   // 0 练习：紫蓝
    [[24,110,180],[18,58,140],[8,16,46]],   // 1 1v1：深蓝
    [[190,92,20],[120,38,30],[18,10,28]],   // 2 淘汰赛：金红
    [[20,140,150],[16,70,110],[8,18,40]],   // 3 比大小：青
    [[130,70,180],[60,40,130],[14,12,36]]   // 4 方程：品红紫
  ];

  function getLevel(){
    try{
      const v=Number(settings&&settings.fx);
      return v===0||v===1?v:2;
    }catch(e){ return 2; }
  }
  function apply(){
    document.body.setAttribute('data-fx',String(level));
    if(canvas) canvas.style.display=(level===0?'none':'');
    if(level===0){
      if(raf){ cancelAnimationFrame(raf); raf=0; }
      if(ctx&&W&&H) draw(0);
    }else if(!raf){
      lastFrame=0;
      raf=requestAnimationFrame(loop);
    }
  }
  function setLevel(v){
    level=(v===0||v===1)?v:2;
    try{ if(settings){ settings.fx=level; saveSettings(); } }catch(e){}
    try{ if(canvas) resizeCanvas(); }catch(e){}
    apply();
    return level;
  }

  /* ---------------- 动态背景 ---------------- */
  function mood(){
    const gs=$('gameScreen');
    if(gs&&/\blegend\b/.test(gs.className)) return 2;
    if(gs&&/\branked\b/.test(gs.className)) return 1;
    const m=(typeof currentMode!=='undefined')?currentMode:'';
    if(m==='compare') return 3;
    if(m==='eq'||m==='sys') return 4;
    return 0;
  }
  function resizeCanvas(){
    if(!canvas||!ctx) return;
    W=Math.max(1,window.innerWidth); H=Math.max(1,window.innerHeight);
    dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.floor(W*dpr); canvas.height=Math.floor(H*dpr);
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const n=level===2?62:(level===1?24:0);
    stars=[];
    for(let i=0;i<n;i++){
      stars.push({x:Math.random()*W,y:Math.random()*H,r:0.5+Math.random()*1.8,
                  v:0.12+Math.random()*0.5,a:0.18+Math.random()*0.5,p:Math.random()*6.28});
    }
  }
  function draw(now){
    if(!ctx||!W||!H) return;
    const t=now/1000, pal=PALETTES[mood()]||PALETTES[0];
    const g=ctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'rgb('+pal[2].join(',')+')');
    g.addColorStop(.55,'rgb('+pal[1].map(v=>Math.round(v*.55)).join(',')+')');
    g.addColorStop(1,'rgb('+pal[2].join(',')+')');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

    if(level>0){
      for(let i=0;i<3;i++){
        const x=W*(0.5+0.34*Math.sin(t*(0.13+i*0.047)+i*2.15));
        const y=H*(0.42+0.26*Math.cos(t*(0.11+i*0.033)+i*1.7));
        const r=Math.max(W,H)*(0.38+0.09*i);
        const c=pal[i];
        const rg=ctx.createRadialGradient(x,y,0,x,y,r);
        rg.addColorStop(0,'rgba('+c.join(',')+','+(0.30-0.06*i)+')');
        rg.addColorStop(1,'rgba('+c.join(',')+',0)');
        ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
      }
      // 底部透视网格：短视频画面里的「科技感」底纹
      ctx.strokeStyle='rgba(170,150,255,.075)'; ctx.lineWidth=1;
      const hy=H*0.62, horizon=hy+18;
      for(let i=1;i<=12;i++){
        const p=i/12, y=horizon+(H-horizon)*p*p;
        ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();
      }
      for(let i=-10;i<=10;i++){
        ctx.beginPath();ctx.moveTo(W/2+i*18,horizon);ctx.lineTo(W/2+i*W*0.16,H);ctx.stroke();
      }
      for(let i=0;i<stars.length;i++){
        const s=stars[i];
        const y=((s.y-t*s.v*22)%H+H)%H;
        ctx.globalAlpha=s.a*(0.55+0.45*Math.sin(t*1.5+s.p));
        ctx.fillStyle='#fff'; ctx.beginPath();ctx.arc(s.x,y,s.r,0,6.283);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
  }
  function loop(now){
    if(now-lastFrame<33){ raf=requestAnimationFrame(loop); return; }
    lastFrame=now;
    if(!hidden) draw(now);
    raf=requestAnimationFrame(loop);
  }
  function initBg(){
    canvas=$('v430Bg');
    if(!canvas||!canvas.getContext) return;
    ctx=canvas.getContext('2d');
    if(!ctx) return;
    resizeCanvas();
    window.addEventListener('resize',resizeCanvas,{passive:true});
    document.addEventListener('visibilitychange',()=>{ hidden=!!document.hidden; lastFrame=0; });
    apply();
  }

  /* ---------------- 反馈粒子 ---------------- */
  function layer(){
    if(fxLayer&&fxLayer.parentNode) return fxLayer;
    fxLayer=$('v430FxLayer');
    if(!fxLayer){
      fxLayer=document.createElement('div');
      fxLayer.className='v430-fx-layer'; fxLayer.id='v430FxLayer';
      document.body.appendChild(fxLayer);
    }
    return fxLayer;
  }
  function burst(x,y,n,color){
    if(level===0) return;
    n=level===1?Math.max(3,Math.ceil(n/2)):n;
    const L=layer();
    for(let i=0;i<n;i++){
      const s=document.createElement('i');
      s.className='v430-burst';
      const a=Math.random()*6.283, d=26+Math.random()*86;
      s.style.left=x+'px'; s.style.top=y+'px';
      s.style.color=color; s.style.background=color;
      s.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');
      s.style.setProperty('--dy',Math.round(Math.sin(a)*d)+'px');
      s.style.animationDelay=(Math.random()*0.09)+'s';
      L.appendChild(s);
      setTimeout(()=>{ if(s.parentNode) s.parentNode.removeChild(s); },950);
    }
  }
  function floatText(text,x,y,cls){
    if(level===0) return;
    const el=document.createElement('div');
    el.className='v430-float '+(cls||'');
    el.textContent=text;
    el.style.left=x+'px'; el.style.top=y+'px';
    layer().appendChild(el);
    setTimeout(()=>{ if(el.parentNode) el.parentNode.removeChild(el); },1050);
  }
  function flash(el,cls,dur){
    if(!el||level===0) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(()=>el.classList.remove(cls),dur||300);
  }
  /* v4.4.0：从连击格飘出黄色 +1（复刻排位 .rk-gain 的弹出手感） */
  function plusPop(text,x,y){
    if(level===0) return;
    const el=document.createElement('div');
    el.className='v430-plus';
    el.textContent=text||'+1';
    el.style.left=x+'px'; el.style.top=y+'px';
    document.body.appendChild(el);
    setTimeout(()=>{ if(el.parentNode) el.parentNode.removeChild(el); },950);
  }
  /* v4.4.0：连击格飘字（自动定位到连击格上方） */
  function comboPlus(){
    const chip=$('v430Combo');
    if(!chip) return;
    const r=chip.getBoundingClientRect();
    if(!r.width&&!r.height) return;
    plusPop('+1',r.left+r.width/2,r.top-2);
  }
  /* v4.4.0：敌人炸碎碎片（碎片爆散 + 淡出） */
  function shatter(x,y,n,colors){
    if(level===0) return;
    n=level===1?Math.max(4,Math.ceil(n/2)):n;
    const pal=colors||['#ff8a65','#ffd54f','#ff5252','#ffe082','#ff7043','#e53935'];
    const L=layer();
    for(let i=0;i<n;i++){
      const s=document.createElement('i');
      s.className='v430-shard';
      const a=Math.random()*6.283, d=40+Math.random()*110;
      const size=5+Math.floor(Math.random()*8);
      s.style.left=x+'px'; s.style.top=y+'px';
      s.style.width=size+'px'; s.style.height=size+'px';
      const c=pal[Math.floor(Math.random()*pal.length)];
      s.style.background=c; s.style.boxShadow='0 0 8px '+c;
      s.style.setProperty('--sx',Math.round(Math.cos(a)*d)+'px');
      s.style.setProperty('--sy',Math.round(Math.sin(a)*d-40-Math.random()*60)+'px');
      s.style.setProperty('--rot',Math.round((Math.random()*720-360))+'deg');
      s.style.animationDelay=(Math.random()*0.08)+'s';
      L.appendChild(s);
      setTimeout(()=>{ if(s.parentNode) s.parentNode.removeChild(s); },1150);
    }
  }
  /* v4.4.0：里程碑横幅（横幅 + 晃动），秘境血量里程碑 / 终极挑战关卡里程碑共用 */
  function milestone(main,sub,opts){
    opts=opts||{};
    banner(main,sub||'');
    if(opts.shake!==false) shake();
    if(opts.burst){
      const c=centerOfProblem();
      burst(c.x,c.y,opts.burst,opts.color||'#ffd54f');
    }
  }
  function shake(){
    if(level<2) return;
    const c=document.querySelector('.container');
    if(!c) return;
    c.classList.remove('v430-shake'); void c.offsetWidth; c.classList.add('v430-shake');
    setTimeout(()=>c.classList.remove('v430-shake'),260);
  }
  function banner(main,sub){
    const b=$('v430Banner');
    if(!b||level===0) return;
    const m=$('v430BannerMain'), s=$('v430BannerSub');
    if(m) m.textContent=main;
    if(s) s.textContent=sub||'';
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(banner._t);
    banner._t=setTimeout(()=>b.classList.remove('show'),1400);
  }
  function centerOfProblem(){
    const p=$('problemContainer');
    if(!p) return {x:window.innerWidth/2,y:window.innerHeight/2};
    const r=p.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+Math.min(r.height*0.45,100)};
  }

  /* ---------------- 本局高光统计 ---------------- */
  function startRun(){
    run.start=Date.now(); run.correct=0; run.wrong=0; run.combo=0; run.maxCombo=0;
    run.fastest=Infinity; run.finished=false;
    run.mode=(typeof currentMode!=='undefined')?currentMode:'calc';
    updateStrip();
  }
  function onCorrect(o){
    o=o||{};
    let comboUp=false;
    if(run.start&&!run.finished){
      run.correct++;
      run.combo++;                                  // v4.3.1：本局实时连击，从 0 起算
      run.maxCombo=Math.max(run.maxCombo,run.combo);
      comboUp=true;
      const e=Number(o.elapsed)||0;
      if(e>0&&e<run.fastest) run.fastest=e;
    }
    // v4.3.1：一般模式移除「挡题」特效（题目中心冒出的 +分/COMBO 飘字与粒子迸发）。
    // 保留闪光、震动、连击横幅等其它特效；排位不受影响。
    if(level===0) return;
    const st=run.combo, gain=Math.round(Number(o.gain)||0);
    flash($('problemContainer'),'v430-hit',320);
    if(comboUp){ updateStrip(); comboPlus(); }   // v4.4.0：先刷新连击数值，再从连击格飘出黄色 +1
    if(st>=10||gain>=2500) shake();
    if(st>0&&st%10===0) banner('COMBO ×'+st,'连击爆发 · 保持节奏');
  }
  function onWrong(){
    if(run.start&&!run.finished){ run.wrong++; run.combo=0; }
    if(level===0) return;
    updateStrip();                                 // v4.4.0：答错立即把连击归零显示
    flash($('problemContainer'),'v430-bad',320);
  }
  function runStats(){
    return {mode:run.mode,correct:run.correct,wrong:run.wrong,combo:run.combo,maxCombo:run.maxCombo,
            fastest:isFinite(run.fastest)?Math.round(run.fastest*100)/100:0};
  }

  /* ---------------- 信息展示 ---------------- */
  function tierLabel(){
    try{
      const el=$('reSub');
      if(el&&el.textContent) return el.textContent.split(' · ').slice(0,2).join(' ');
    }catch(e){}
    return '排位战';
  }
  function updateStrip(){
    const gs=$('gameScreen');
    if(gs&&gs.className.indexOf('ranked')>=0) return;   // 排位走 updateRankedStrip
    document.body.classList.remove('v430-ranked');        // v4.4.0：一般模式隐藏「段位」格
    const combo=$('v430Combo'), speed=$('v430Speed'), best=$('v430Best'), tier=$('v430Tier');
    const st=run.combo;                                  // v4.3.1：本局实时连击，从 0 起算
    if(combo){ combo.textContent='×'+st; const chip=combo.parentNode; if(chip) chip.classList.toggle('hot',st>=10); }
    if(speed) speed.textContent=(typeof gameActive!=='undefined'&&gameActive&&typeof startTime!=='undefined')
      ?(((Date.now()-startTime)/1000).toFixed(1)+'s'):'—';
    if(best) best.textContent=Number(typeof bestScoreBeforeRun!=='undefined'?bestScoreBeforeRun:0).toLocaleString('zh-CN');
    if(tier) tier.textContent=tierLabel();
  }
  function startRanked(){
    ranked.start=Date.now(); ranked.correct=0; ranked.wrong=0;
    ranked.combo=0; ranked.maxCombo=0;
    ranked.fastest=Infinity; ranked.finished=false;
    ranked.legend=/\/blegend\b/.test(($('gameScreen')||{}).className||'');
    updateRankedStrip(null);
  }
  function onRankCorrect(o){
    o=o||{};
    if(ranked.start&&!ranked.finished){
      ranked.correct++;
      const e=Number(o.elapsed)||0;
      if(e>0&&e<ranked.fastest) ranked.fastest=e;
      ranked.combo++;
      ranked.maxCombo=Math.max(ranked.maxCombo,ranked.combo);
    }
    if(level===0) return;
    const c=centerOfProblem(), gain=Math.round(Number(o.gain)||0);
    floatText('+'+gain,c.x,c.y,'gain');
    burst(c.x,c.y,gain>=1200?14:7,'#ffe082');
    flash($('problemContainer'),'v430-hit',300);
  }
  function onRankWrong(){
    if(ranked.start&&!ranked.finished){ ranked.wrong++; ranked.combo=0; }
    if(level===0) return;
    const c=centerOfProblem();
    floatText('MISS',c.x,c.y,'bad');
    flash($('problemContainer'),'v430-bad',300);
  }
  function rankedStats(){
    return {legend:ranked.legend,correct:ranked.correct,wrong:ranked.wrong,
            maxCombo:ranked.maxCombo,fastest:isFinite(ranked.fastest)?Math.round(ranked.fastest*100)/100:0};
  }
  function updateRankedStrip(S){
    const gs=$('gameScreen');
    if(!gs||gs.className.indexOf('ranked')<0) return;
    document.body.classList.add('v430-ranked');          // v4.4.0：排位显示「段位」格
    const combo=$('v430Combo'), speed=$('v430Speed'), best=$('v430Best'), tier=$('v430Tier');
    if(combo){ combo.textContent='×'+ranked.combo; const chip=combo.parentNode; if(chip) chip.classList.toggle('hot',ranked.combo>=10); }
    if(speed) speed.textContent=S&&typeof S.myScore==='number'?Math.round(S.myScore).toLocaleString('zh-CN')+' 分':'0 分';
    if(best) best.textContent=S&&S.legend?'淘汰赛':'1v1';
    if(tier) tier.textContent=tierLabel();
  }

  /* ---------------- 结算高光 ---------------- */
  function countUp(el,to,dur){
    if(!el) return;
    const target=Number(to)||0;
    if(level===0||!window.requestAnimationFrame){ el.textContent=String(target); return; }
    const t=performance.now(), ms=dur||900;
    function step(now){
      const p=clamp((now-t)/ms,0,1), e=1-Math.pow(1-p,3);
      el.textContent=Math.round(target*e).toLocaleString('zh-CN');
      if(p<1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function fillHighlight(){
    const box=$('v430Highlight');
    if(!box) return;
    const s=runStats();
    const rows=[
      ['本局答对',s.correct+' 题'],
      ['最高连击','×'+s.maxCombo],
      ['最快答题',(s.fastest?s.fastest.toFixed(2)+' 秒':'—')],
      ['模式',MODE_LABEL[s.mode]||s.mode]
    ];
    let h='<h4>✦ 本 局 高 光</h4>';
    rows.forEach(r=>{ h+='<div class="v430-hrow"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>'; });
    box.innerHTML=h; box.style.display='block';
    box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  }
  function onRunEnd(){
    run.finished=true;
    fillHighlight();
    countUp($('finalScore'),$('finalScore')?$('finalScore').textContent:0,1000);
    countUp($('finalStage'),$('finalStage')?$('finalStage').textContent:0,800);
    const btn=$('v430ShareBtn'); if(btn) btn.style.display='';
  }

  function chicken(res){
    const ov=$('v430Chicken');
    if(!ov||level===0) return;
    res=res||lastResult||{};
    const rank=res.rank||1;
    const t=$('v430ChickenTitle'); if(t) t.textContent='大吉大利 · 今晚吃鸡';
    const k=$('v430ChickenKicker'); if(k) k.textContent='淘 汰 赛 冠 军';
    const r=$('v430ChickenRank'); if(r) r.textContent='第 '+rank+' 名 / 10 · '+(res.pos?tierLabel():'');
    const stats=[
      {'本局得分':Math.round(res.myScore||0).toLocaleString('zh-CN')},
      {'奖杯变化':(res.delta>0?'+':'')+(res.delta||0)},
      {'最高连击':'×'+ranked.maxCombo}
    ];
    const box=$('v430ChickenStats');
    if(box){
      box.innerHTML='';
      stats.forEach(o=>{
        const k2=Object.keys(o)[0], d=document.createElement('div');
        d.className='v430-chicken-stat'; d.textContent=k2;
        const b=document.createElement('b'); b.textContent=o[k2]; d.appendChild(b); box.appendChild(d);
      });
    }
    ov.classList.remove('show'); void ov.offsetWidth; ov.classList.add('show');
    // 金色纸屑
    const c=centerOfProblem();
    burst(c.x,c.y,34,'#ffd54f');
    burst(window.innerWidth*0.28,window.innerHeight*0.35,22,'#fff3b0');
    burst(window.innerWidth*0.72,window.innerHeight*0.35,22,'#ffb300');
    banner('CHICKEN DINNER','十进一 · 你就是最强大脑');
  }
  function closeChicken(){
    const ov=$('v430Chicken'); if(ov) ov.classList.remove('show');
  }
  function onRankResult(res){
    lastResult=res||null;
    ranked.finished=true;
    if(res&&res.win&&res.rank===1){
      setTimeout(()=>chicken(res),850);
    }
  }

  /* ---------------- v4.4.0：秘境 / 终极挑战 里程碑特效 ----------------
     秘境：敌方血量被摧毁 25% / 50% / 75% 时触发横幅 + 晃动。
     终极挑战：到达 50 / 100 / 150 / 200 … 关时触发横幅 + 晃动。
     这两种模式不显示对局信息条，也不做连击 +1 飘字。 */
  const SECRET_MS=[25,50,75];
  const secretMs={done:0};
  function resetSecretMs(){ secretMs.done=0; }
  /* 敌人剩余血量比例 → 已摧毁比例；一次跨多档时只显示最高的那档 */
  function secretMilestone(hp,maxHP){
    if(level===0) return;
    const max=Number(maxHP)||0, cur=Number(hp)||0;
    if(max<=0) return;
    // v4.4.2：敌人已归零（本次直接打死）时不再弹里程碑横幅——马上就结算，避免和炸碎特效撞在一起
    if(cur<=0) return;
    const lostPct=Math.max(0,Math.min(100,(1-cur/max)*100));
    let hit=0;
    for(let i=0;i<SECRET_MS.length;i++){ if(lostPct>=SECRET_MS[i]-0.001) hit=i+1; }
    if(hit<=secretMs.done) return;
    secretMs.done=hit;
    const pct=SECRET_MS[hit-1];
    milestone('已击败 '+pct+'%','敌人剩余 '+Math.round(100-pct)+'% 血量',{burst:16,color:'#ff8a65'});
  }
  /* 终极挑战关卡里程碑：50 的倍数 */
  function ultMilestone(stage){
    if(level===0) return;
    const st=Number(stage)||0;
    if(st<=0||st%50!==0) return;
    milestone('第 '+st+' 关','里程碑达成 · 势不可挡',{burst:18,color:'#7ff0ff'});
  }
  /* ---------------- v4.4.0：敌人炸碎 ---------------- */
  /* v4.4.2：炎魔被炸碎后样式（opacity/transform）会残留，导致下一关看不见它。
     记录被炸碎的元素，resetEnemy() 在进入新关卡时恢复。 */
  const shatteredEls=[];
  function resetEnemy(){
    while(shatteredEls.length){
      const el=shatteredEls.pop();
      if(!el) continue;
      el.style.opacity='';
      el.style.transform='';
      el.style.transition='';
    }
  }
  /* 敌人被炸死：碎片爆散 + 淡出，碎片放完再结算（约 1 秒） */
  function enemyShatter(sel,onDone){
    const el=$(sel||'monsterFighter');
    let cx=window.innerWidth/2, cy=window.innerHeight/2;
    if(el){
      const r=el.getBoundingClientRect();
      if(r.width&&r.height){ cx=r.left+r.width/2; cy=r.top+r.height*0.45; }
      el.style.transition='opacity .28s ease, transform .28s ease';
      el.style.opacity='0';
      el.style.transform='scale(1.12) rotate(6deg)';
      if(shatteredEls.indexOf(el)<0) shatteredEls.push(el);
    }
    shatter(cx,cy,26);
    burst(cx,cy,14,'#ff5252');
    setTimeout(()=>{ if(typeof onDone==='function') onDone(); },1000);
  }

  /* ---------------- 高光卡片（分享） ---------------- */
  function copyText(text){
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text); return true; }
    }catch(e){}
    try{
      const ta=document.createElement('textarea');
      ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); return true;
    }catch(e){ return false; }
  }
  function cardText(){
    if(lastResult){
      return '【最强大脑·淘汰赛冠军】第 '+lastResult.rank+'/10 名，得分 '+
        Math.round(lastResult.myScore||0)+'，奖杯 '+(lastResult.delta>0?'+':'')+lastResult.delta+
        '。大吉大利，今晚吃鸡！';
    }
    const s=runStats();
    return '【最强大脑·'+MODE_LABEL[s.mode]+'】通过 '+s.correct+' 题，最高连击 ×'+s.maxCombo+
      '，最快答题 '+s.fastest+' 秒。来挑战我吧！';
  }
  function roundRect(c,x,y,w,h,r){
    c.beginPath();
    c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
  }
  function makeCard(){
    const Wc=720,Hc=1280;
    const cv=document.createElement('canvas'); cv.width=Wc; cv.height=Hc;
    const c=cv.getContext&&cv.getContext('2d');
    if(!c){ copyText(cardText()); return false; }
    const isRank=!!lastResult;
    const g=c.createLinearGradient(0,0,Wc,Hc);
    g.addColorStop(0,isRank?'#3a1d05':'#160d38');
    g.addColorStop(.5,isRank?'#241529':'#241a58');
    g.addColorStop(1,'#080a18');
    c.fillStyle=g;c.fillRect(0,0,Wc,Hc);
    for(let i=0;i<3;i++){
      const rg=c.createRadialGradient(180+i*180,300+i*220,0,180+i*180,300+i*220,520);
      rg.addColorStop(0,isRank?'rgba(255,190,60,.22)':'rgba(150,110,255,.22)');
      rg.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=rg;c.fillRect(0,0,Wc,Hc);
    }
    // 装饰星
    c.fillStyle='rgba(255,235,170,.75)';
    for(let i=0;i<42;i++){
      const x=(i*137)%Wc, y=(i*271+90)%Hc, r=1+((i*7)%3);
      c.beginPath();c.arc(x,y,r,0,6.283);c.fill();
    }
    roundRect(c,42,42,Wc-84,Hc-84,34);
    c.strokeStyle=isRank?'rgba(255,214,100,.75)':'rgba(180,150,255,.65)';
    c.lineWidth=3;c.stroke();
    c.textAlign='center';c.fillStyle='#ffe680';
    c.font='bold 46px sans-serif';
    c.fillText('最 强 大 脑',Wc/2,150);
    c.font='22px sans-serif';c.fillStyle='#b9a6ff';
    c.fillText(isRank?'淘汰赛 · 冠军时刻':'练习模式 · 本局高光',Wc/2,196);

    const s=runStats();
    const big=isRank?String(Math.round(lastResult.myScore||0)):String(s.maxCombo);
    const bigLabel=isRank?'本 局 得 分':'最 高 连 击';
    c.fillStyle=isRank?'#fff3b0':'#7ff0ff';
    c.font='bold '+(big.length>7?96:132)+'px sans-serif';
    c.shadowColor=isRank?'rgba(255,180,40,.8)':'rgba(80,220,255,.8)';
    c.shadowBlur=32;c.fillText(big,Wc/2,400);c.shadowBlur=0;
    c.fillStyle='#cfc7f5';c.font='24px sans-serif';c.fillText(bigLabel,Wc/2,446);

    const rows=isRank?[
      ['最终名次','第 '+lastResult.rank+' 名 / 10'],
      ['奖杯变化',(lastResult.delta>0?'+':'')+lastResult.delta],
      ['当前段位',tierLabel()],
      ['答对题数',String(ranked.correct)]
    ]:[
      ['答对题数',s.correct+' 题'],
      ['答错题数',s.wrong+' 题'],
      ['最快答题',s.fastest?s.fastest.toFixed(2)+' 秒':'—'],
      ['题目模式',MODE_LABEL[s.mode]||s.mode]
    ];
    rows.forEach((r,i)=>{
      const y=570+i*112;
      roundRect(c,86,y,Wc-172,86,18);
      c.fillStyle='rgba(255,255,255,.06)';c.fill();
      c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.stroke();
      c.textAlign='left';c.fillStyle='#9f93d6';c.font='22px sans-serif';c.fillText(r[0],118,y+54);
      c.textAlign='right';c.fillStyle='#fff';c.font='bold 32px sans-serif';c.fillText(r[1],Wc-118,y+57);
    });
    c.textAlign='center';
    c.fillStyle=isRank?'#ffe0a0':'#b9a6ff';c.font='bold 30px sans-serif';
    c.fillText(isRank?'大吉大利 · 今晚吃鸡':'连击不停 · 大脑在线',Wc/2,1100);
    c.fillStyle='#8f86b8';c.font='20px sans-serif';
    c.fillText(new Date().toLocaleDateString('zh-CN')+' · 数学竞技',Wc/2,1150);

    const img=$('v430CardImg'), modal=$('v430CardModal');
    if(img&&modal){
      img.src=cv.toDataURL('image/png');
      modal.classList.add('show');
    }
    return true;
  }
  function closeCard(){
    const m=$('v430CardModal'); if(m) m.classList.remove('show');
  }
  function copyResult(){
    const ok=copyText(cardText());
    const tip=$('v430CardTip');
    if(tip) tip.textContent=ok?'战绩文案已复制，可以直接粘贴到评论区':'复制失败，请长按图片保存';
  }
  /* v4.4.3：保存图片 —— APK 内走原生桥接写入相册；浏览器内提示长按系统菜单 */
  function saveCardImage(){
    const img=$('v430CardImg'), tip=$('v430CardTip');
    if(!img||!img.src||img.src.indexOf('data:image')!==0) return;
    const bridge=window.AndroidSave;
    if(bridge&&typeof bridge.saveImage==='function'){
      if(tip) tip.textContent='正在保存…';
      try{ bridge.saveImage(img.src); }
      catch(e){ if(tip) tip.textContent='保存失败，请长按图片重试'; }
    }else if(tip){
      tip.textContent='浏览器环境：请长按图片选择「保存图片」';
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindSettings(){
    const sel=$('setFxLevel');
    if(!sel||sel.dataset.v430) return;
    sel.dataset.v430='1';
    sel.value=String(level);
    sel.addEventListener('change',e=>{
      setLevel(Number(e.target.value));
      const v=$('setFxLevelVal'); if(v) v.textContent=sel.options[sel.selectedIndex].text;
    });
  }
  function bindCore(){
    const pairs=[
      ['v430ShareBtn',()=>makeCard()],
      ['v430ChickenCard',()=>makeCard()],
      ['v430ChickenClose',closeChicken],
      ['v430CardClose',closeCard],
      ['v430CardCopy',copyResult],
      ['v430CardSave',saveCardImage]
    ];
    pairs.forEach(p=>{
      const el=$(p[0]); if(el&&!el.dataset.v430){ el.dataset.v430='1'; el.addEventListener('click',p[1]); }
    });
    const cm=$('v430CardModal');
    if(cm&&!cm.dataset.v430){ cm.dataset.v430='1'; cm.addEventListener('click',e=>{ if(e.target===cm) closeCard(); }); }
    /* v4.4.4：猫咪伙伴点击互动 —— 抖动 + 猫语音 + 随机夸奖气泡 */
    const cat=$('catBuddy');
    if(cat&&!cat.dataset.v430){
      cat.dataset.v430='1';
      cat.addEventListener('click',()=>{
        cat.classList.remove('v430-cat-shake'); void cat.offsetWidth;
        cat.classList.add('v430-cat-shake');
        try{ if(typeof catPraise==='function') catPraise(); }catch(e){}
      });
    }
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape') return;
      const cm2=$('v430CardModal'); if(cm2&&cm2.classList.contains('show')) closeCard();
      const ck=$('v430Chicken'); if(ck&&ck.classList.contains('show')) closeChicken();
    });
  }
  function init(){
    level=getLevel();
    initBg();
    bindCore();
    apply();
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindSettings);
    else bindSettings();
  }

  window.V430={
    init:init,getLevel:getLevel,setLevel:setLevel,
    startRun:startRun,onCorrect:onCorrect,onWrong:onWrong,onRunEnd:onRunEnd,
    startRanked:startRanked,onRankCorrect:onRankCorrect,onRankWrong:onRankWrong,
    onRankResult:onRankResult,updateStrip:updateStrip,updateRankedStrip:updateRankedStrip,
    banner:banner,makeCard:makeCard,chicken:chicken,countUp:countUp,
    // v4.4.0：连击 +1 飘字 / 敌人碎片 / 里程碑横幅
    plusPop:plusPop,comboPlus:comboPlus,shatter:shatter,milestone:milestone,
    // v4.4.0：秘境血量里程碑 / 终极挑战关卡里程碑
    secretMilestone:secretMilestone,ultMilestone:ultMilestone,resetSecretMs:resetSecretMs,
    enemyShatter:enemyShatter,resetEnemy:resetEnemy,
    stats:function(){ return {run:runStats(),ranked:rankedStats(),lastResult:lastResult}; },
    __dev:{burst:burst,floatText:floatText,closeChicken:closeChicken,closeCard:closeCard,
           copyText:copyText,cardText:cardText,PALETTES:PALETTES}
  };
})();


