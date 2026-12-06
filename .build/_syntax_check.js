
/* ================= 游戏状态 ================= */
const MAX_LIFE = 200;   // 血量上限（翻倍，容错更高）
let currentMode = 'calc';   // 'calc' 心算 | 'compare' 比大小 | 'eq' 解方程 | 'sys' 方程组（v2.4.0）
/* v2.2.0 难度档位：原版设定=困难；关卡放大系数 1/3/10；热身 20/40/80；起点回退 50/100/200；金币倍率 1/0.5/0.15 */
const DIFF_CFG={
  hard:  {key:'hard',  name:'困难', factor:1,  startOffset:50,  warmup:20, coinRate:1},
  normal:{key:'normal',name:'普通', factor:3,  startOffset:100, warmup:40, coinRate:0.5},
  easy:  {key:'easy',  name:'简单', factor:10, startOffset:200, warmup:80, coinRate:0.25}   // v2.5.0：0.15 → 0.25
};
const GAME_VERSION='2.5.0';     // 控制台对外暴露的版本标识
let currentDifficulty='hard';   // 本局难度
let fromStartRun=false;         // v2.2.0 从头开始：不从历史最高关定制热身

/* ================= v2.5.0 设置（暂停语义 / 音量 / 字体 / 模型倍率） ================= */
const SETTINGS_KEY='mathbrain_settings_v1';
const DEFAULT_SETTINGS={pauseNow:false,music:35,sfx:70,voice:60,font:100,model:100};
function loadSettings(){
  let o={};
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(SETTINGS_KEY);
    if(!raw) raw=localStorage.getItem(SETTINGS_KEY);
    if(raw) o=JSON.parse(raw)||{};
  }catch(e){}
  const s=Object.assign({},DEFAULT_SETTINGS,o);
  s.pauseNow=!!s.pauseNow;
  ['music','sfx','voice','font','model'].forEach(k=>{ s[k]=Math.max(k==='font'||k==='model'?30:0,Math.min(k==='font'||k==='model'?300:100,Number(s[k])||0)); });
  return s;
}
let settings=loadSettings();
function saveSettings(){
  try{ const s=JSON.stringify(settings); if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(SETTINGS_KEY,s); localStorage.setItem(SETTINGS_KEY,s); }catch(e){}
}
function applyDisplaySettings(){
  const base=(window.innerWidth<=560?15:16);
  document.documentElement.style.fontSize=(base*settings.font/100)+'px';
  document.documentElement.style.setProperty('--model-user',String(settings.model/100));
}
applyDisplaySettings();

/* ================= v2.5.0 Web Audio（v2.5.1 重写：音区上移、音色柔和、去掉猎奇感） ================= */
const AudioSys={
  ctx:null,comp:null,bus:null,musicGain:null,sfxGain:null,voiceGain:null,echo:null,echoSend:null,
  timer:null,step:0,mode:'',
  ensure(){
    if(this.ctx){
      if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
      return true;
    }
    try{
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
      const c=this.ctx=new AC();
      const comp=this.comp=c.createDynamicsCompressor();
      comp.threshold.value=-16; comp.knee.value=20; comp.ratio.value=3;
      comp.attack.value=0.008; comp.release.value=0.25;
      const bus=this.bus=c.createGain(); bus.gain.value=0.9;
      bus.connect(comp); comp.connect(c.destination);
      // 短延时混响：让声音有一点空间感，不发干
      const d=c.createDelay(0.6); d.delayTime.value=0.21;
      const fb=c.createGain(); fb.gain.value=0.2;
      const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1900;
      d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(bus);
      this.echo=d;
      this.echoSend=c.createGain(); this.echoSend.gain.value=0.4; this.echoSend.connect(d);
      this.musicGain=c.createGain(); this.musicGain.connect(bus); this.musicGain.connect(this.echoSend);
      this.sfxGain=c.createGain(); this.sfxGain.connect(bus);
      this.voiceGain=c.createGain(); this.voiceGain.connect(bus);
      this.sync(); return true;
    }catch(e){ return false; }
  },
  sync(){
    if(!this.ctx) return;
    this.musicGain.gain.value=settings.music/100*0.55;
    this.sfxGain.gain.value=settings.sfx/100*0.70;
    this.voiceGain.gain.value=settings.voice/100*0.60;
  },
  // 音乐单音：基音 + 轻微八度泛音，柔和起音
  playNote(freq,t,dur,type,gain){
    if(!this.ctx) return;
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    const o2=this.ctx.createOscillator(), g2=this.ctx.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    o2.type='sine'; o2.frequency.value=freq*2; g2.gain.value=0.22;
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(gain||0.3,t+0.06);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.musicGain);
    o.start(t); o2.start(t); o.stop(t+dur+0.05); o2.stop(t+dur+0.05);
  },
  sfxTone(freq,dur,gain,t,type,slide){
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
    if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40,slide),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(gain||0.15,t+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t+dur+0.03);
  },
  noise(dur,gain,cut,t){
    const c=this.ctx, len=Math.max(1,Math.floor(c.sampleRate*dur));
    const buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++){ const e=1-i/len; d[i]=(Math.random()*2-1)*e*e; }
    const src=c.createBufferSource(); src.buffer=buf;
    const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=cut||1200;
    const g=c.createGain(); g.gain.value=gain||0.2;
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t||c.currentTime);
  },
  sfx(name){
    if(!this.ensure()||settings.sfx<=0) return;
    const t=this.ctx.currentTime;
    if(name==='star'){
      // 清脆风铃，不刺耳
      this.sfxTone(1318,0.32,0.13,t,'sine');
      this.sfxTone(1760,0.28,0.10,t+0.05,'sine');
      this.sfxTone(2637,0.18,0.05,t+0.10,'sine');
    }else if(name==='knife'){
      // 短促“嗖”，去掉高频锯齿
      this.noise(0.09,0.15,4200,t);
      this.sfxTone(760,0.16,0.11,t,'sine',300);
    }else if(name==='bomb'){
      // 闷响，不炸耳
      this.sfxTone(130,0.36,0.26,t,'sine',52);
      this.noise(0.26,0.18,600,t);
    }else if(name==='click'){
      this.sfxTone(880,0.07,0.05,t,'sine');
    }
  },
  voice(name){
    if(!this.ensure()||settings.voice<=0) return;
    const c=this.ctx, t=c.currentTime;
    if(name==='cat'){
      // 两声软糯“喵”，可爱但不过分卡通
      const meow=(t0,f0,f1,f2,dur,gain)=>{
        const o=c.createOscillator(), g=c.createGain(), lp=c.createBiquadFilter();
        const lfo=c.createOscillator(), lg=c.createGain();
        o.type='sine'; lp.type='lowpass'; lp.frequency.value=2600;
        o.frequency.setValueAtTime(f0,t0);
        o.frequency.exponentialRampToValueAtTime(f1,t0+dur*0.45);
        o.frequency.exponentialRampToValueAtTime(f2,t0+dur);
        lfo.frequency.value=7; lg.gain.value=9;
        lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001,t0);
        g.gain.exponentialRampToValueAtTime(gain,t0+0.05);
        g.gain.setValueAtTime(gain*0.9,t0+dur*0.55);
        g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
        o.connect(lp); lp.connect(g); g.connect(this.voiceGain);
        o.start(t0); lfo.start(t0); o.stop(t0+dur+0.05); lfo.stop(t0+dur+0.05);
      };
      meow(t,760,1040,700,0.30,0.20);
      setTimeout(()=>{ if(!this.ctx||settings.voice<=0) return; meow(this.ctx.currentTime,720,960,640,0.26,0.16); },270);
    }else{
      // 螃蟹：低沉但圆润的反派腔（三角波+低通+双八度泛音+慢颤音）
      const o=c.createOscillator(), o2=c.createOscillator(), g=c.createGain(), g2=c.createGain(), lp=c.createBiquadFilter();
      const lfo=c.createOscillator(), lg=c.createGain();
      o.type='triangle'; lp.type='lowpass'; lp.frequency.value=950;
      o.frequency.setValueAtTime(185,t); o.frequency.linearRampToValueAtTime(132,t+0.5);
      o2.type='sine'; o2.frequency.setValueAtTime(396,t); o2.frequency.linearRampToValueAtTime(288,t+0.5); g2.gain.value=0.35;
      lfo.frequency.value=5; lg.gain.value=5;
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.24,t+0.07);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.58);
      o.connect(lp); o2.connect(g2); g2.connect(g); lp.connect(g); g.connect(this.voiceGain);
      o.start(t); o2.start(t); lfo.start(t);
      o.stop(t+0.62); o2.stop(t+0.62); lfo.stop(t+0.62);
    }
  },
  music(mode){
    if(mode===this.mode) return;
    this.mode=mode||'';
    if(this.timer){ clearInterval(this.timer); this.timer=null; }
    if(!mode||!settings.music||!this.ensure()) return;
    // 各模式一段短循环：旋律都在 390~880Hz，手机外放能听清；bass 每 4 拍一次
    const cfg={
      calc:   {m:[523,659,784,659,587,784,659,523], b:[262,262,196,196], w:'sine',     ms:520},
      compare:{m:[440,523,659,523,587,659,523,440], b:[220,220,175,175], w:'sine',     ms:560},
      eq:     {m:[523,587,659,784,880,784,659,587], b:[262,262,220,220], w:'sine',     ms:500},
      sys:    {m:[587,698,784,880,784,698,587,523], b:[294,294,220,220], w:'sine',     ms:500},
      secret: {m:[659,784,880,784,659,587,659,784], b:[220,220,262,262], w:'triangle', ms:520},
      ult:    {m:[392,466,523,466,392,349,392,523], b:[196,196,175,175], w:'triangle', ms:470}
    };
    const c=cfg[mode]||cfg.calc;
    this.step=0;
    const tick=()=>{
      if(!this.ctx||!settings.music||this.mode!==mode) return;
      const t=this.ctx.currentTime, k=this.step%c.m.length;
      this.playNote(c.m[k],t,0.40,c.w,0.32);
      if(this.step%4===0) this.playNote(c.b[((this.step/4)|0)%c.b.length],t,0.85,'sine',0.20);
      this.step++;
    };
    tick(); this.timer=setInterval(tick,c.ms);
  }
};
// 每次触摸都尝试恢复音频（部分 WebView 首次手势后仍可能被挂起）
window.addEventListener('pointerdown',()=>AudioSys.ensure());
document.addEventListener('touchstart',()=>AudioSys.ensure(),{passive:true});
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') AudioSys.ensure(); });


/* v2.5.0：设置面板交互（v2.5.1：面板 DOM 在脚本之后，需等文档就绪再绑定） */
function initSettingsUI(){
  const modal=document.getElementById('settingsModal'), btn=document.getElementById('settingsBtn');
  const closeBtn=document.getElementById('setCloseBtn');
  if(!modal||!btn) return;
  const el=id=>document.getElementById(id);
  function sync(){
    el('setPauseNow').checked=settings.pauseNow;
    el('setPauseNowVal').textContent=settings.pauseNow?'开':'关';
    [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],['setVoiceVol','voice','setVoiceVolVal',''],
     ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{
      el(a[0]).value=settings[a[1]];
      el(a[2]).textContent=(a[1]==='font'||a[1]==='model')?(settings[a[1]]/100).toFixed(2)+a[3]:String(settings[a[1]]);
    });
  }
  btn.addEventListener('click',()=>{ AudioSys.ensure(); sync(); modal.style.display='flex'; });
  if(closeBtn) closeBtn.addEventListener('click',()=>{ saveSettings(); modal.style.display='none'; });
  modal.addEventListener('click',e=>{ if(e.target===modal){ saveSettings(); modal.style.display='none'; } });
  el('setPauseNow').addEventListener('change',e=>{ settings.pauseNow=e.target.checked; el('setPauseNowVal').textContent=settings.pauseNow?'开':'关'; saveSettings(); });
  [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],['setVoiceVol','voice','setVoiceVolVal',''],
   ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{
    el(a[0]).addEventListener('input',e=>{
      settings[a[1]]=Number(e.target.value);
      el(a[2]).textContent=(a[1]==='font'||a[1]==='model')?(settings[a[1]]/100).toFixed(2)+a[3]:String(settings[a[1]]);
      AudioSys.sync(); applyDisplaySettings(); saveSettings();
    });
  });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initSettingsUI);
else initSettingsUI();
const HISTORY_KEY = 'mathbrain_stage_history_v2';   // v2: 按模式分别记录
const HISTORY_SIZE = 10;
let startStage = 1;     // 本局起点（由历史最高关决定）
let currentStage = 1;
let life = MAX_LIFE;
let score = 0;
let streak = 0;
let wrongStreak = 0;         // v8.7：连续错误数（比大小扣血公式用；答对清零、答错+1）
let currentInput = "";
let currentProblem = "";
let currentAnswer;       // calc: BigInt 数值 | compare: '<' '=' '>'
let startTime = 0;
let lifeInterval = null;
let gameActive = false;
let answerLocked = false;    // 判题锁：答对后到下一题生成前，禁止重复判题
let noSpecialCount = 0;      // 比大小模式：π/e 连续未出现计数（保底5用）
let noDoubleExpCount = 0;    // 比大小模式：双指数题连续未出现计数（保底3用）

/* ================= v1.2.0 金币与宠物系统（心情值已删除，只保留等级） ================= */
const V7_KEY='mathbrain_v7_v1';   // 沿用存档 key，向后兼容旧档（升级时自动迁移等级）
// 新等级体系：等级无上限；从等级 L 升到 L+1 花金币 100+20L，L>=30 且 L 为 5 的倍数时另需 1 钥匙
function petPrice(level){ return 100+20*level; }
function petKeyPrice(level){ return (level>=30&&level%5===0)?1:0; }
function petCfgFor(level){ const L=Math.max(1,Math.floor(Number(level)||1)); return {price:petPrice(L),keyPrice:petKeyPrice(L)}; }
function petCfg(){ return petCfgFor(loadV7().petLevel); }
// 旧等级 → 新等级继承：1-10 按表；>=11 用 30+(旧-10)*5（旧12→新40，旧68→新320）
const PET_INHERIT=[1,3,5,7,10,13,16,19,24,30];
function inheritLevel(oldLv){
  const L=Math.max(1,Math.floor(Number(oldLv)||1));
  if(L<=10) return PET_INHERIT[L-1];
  return 30+(L-10)*5;
}
function defaultV7(){ return {coins:0,keys:0,crystals:0,keyClaimed:[],petLevel:1,lvMigrated:true,lastDecay:0}; }
function loadV7(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(V7_KEY);
    if(!raw) raw=localStorage.getItem(V7_KEY);
    const o=raw?JSON.parse(raw):null;
    if(!o||typeof o!=='object'||Array.isArray(o)) return defaultV7();
    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=40):[];
    const migrated=o.lvMigrated===true;
    const out={
      coins:Math.max(0,Math.floor(Number(o.coins)||0)),
      keys:Math.max(0,Math.floor(Number(o.keys)||0)),
      crystals:Math.max(0,Math.floor(Number(o.crystals)||0)),
      keyClaimed:claimed,
      petLevel:migrated?Math.max(1,Math.floor(Number(o.petLevel)||1)):inheritLevel(o.petLevel),
      lvMigrated:true,
      lastDecay:Number(o.lastDecay)||0
    };
    if(!migrated) saveV7(out);   // 旧档迁移一次即持久化，避免再次迁移导致等级翻倍
    return out;
  }catch(e){return defaultV7();}
}
function saveV7(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(V7_KEY,s); }catch(e){}
  try{ localStorage.setItem(V7_KEY,s); }catch(e){}
}
// 上次凌晨3点的时间戳（终极挑战每日刷新用；北京时间=本地时间）
function last3am(now){
  const n=(now instanceof Date)?now.getTime():Number(now)||Date.now();
  const d=new Date(n);
  d.setHours(3,0,0,0);
  if(n<d.getTime()) d.setDate(d.getDate()-1);
  return d.getTime();
}

/* ================= v2.0.0 赛季系统 ================= */
const SEASON_KEY='mathbrain_season_v1';
const SEASONS=[
  {id:'spring',name:'春季',skill:'强身健体',month:3},
  {id:'summer',name:'夏季',skill:'悉心保养',month:6},
  {id:'autumn',name:'秋季',skill:'黄牌警告',month:9},
  {id:'winter',name:'冬季',skill:'凛冽寒风',month:12}
];
function seasonStartTs(year,month){ return new Date(year,month-1,1,3,0,0,0).getTime(); }
function seasonAt(now){
  // v2.2.6 调试钩子：正式版没有 dbgSeasonOverride，typeof 判定后行为不变
  if(typeof dbgSeasonOverride!=='undefined' && dbgSeasonOverride){
    const c=SEASONS.filter(s=>s.id===dbgSeasonOverride)[0];
    if(c) return {id:c.id,name:c.name,skill:c.skill,year:new Date().getFullYear(),key:'dbg-'+c.id};
  }
  const n=(now instanceof Date)?now.getTime():Number(now)||Date.now();
  const d=new Date(n), y=d.getFullYear();
  let cfg, year=y;
  if(n>=seasonStartTs(y,12)) cfg=SEASONS[3];
  else if(n>=seasonStartTs(y,9)) cfg=SEASONS[2];
  else if(n>=seasonStartTs(y,6)) cfg=SEASONS[1];
  else if(n>=seasonStartTs(y,3)) cfg=SEASONS[0];
  else{ cfg=SEASONS[3]; year=y-1; }
  return {id:cfg.id,name:cfg.name,skill:cfg.skill,year:year,key:year+'-'+cfg.id};
}
function seasonIdAt(now){ return seasonAt(now).key; }
function seasonSave(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(SEASON_KEY,s); }catch(e){}
  try{ localStorage.setItem(SEASON_KEY,s); }catch(e){}
}
function seasonLoad(now){
  const id=seasonIdAt(now);
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(SEASON_KEY);
    if(!raw) raw=localStorage.getItem(SEASON_KEY);
    const o=raw?JSON.parse(raw):null;
    if(o&&o.id===id&&o.levels&&typeof o.levels==='object'){
      const lv={spring:1,summer:1,autumn:1,winter:1};
      SEASONS.forEach(s=>{ lv[s.id]=Math.max(1,Math.floor(Number(o.levels[s.id])||1)); });
      return {id:id,levels:lv};
    }
  }catch(e){}
  const fresh={id:id,levels:{spring:1,summer:1,autumn:1,winter:1}};
  seasonSave(fresh);   // 新赛季或首次进入：全部技能从1级开始
  return fresh;
}
function seasonInfo(now){
  const cur=seasonAt(now), st=seasonLoad(now);
  return {id:cur.id,name:cur.name,skill:cur.skill,key:cur.key,year:cur.year,
          level:st.levels[cur.id]||1,levels:st.levels,
          unlocked:loadV7().petLevel>=15};
}
// 升级到 L+1 的消耗；1-5:20L，6-10:30L-50，11+:50L-250；20级起每20级水晶+1
function seasonCost(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  const gold=L<=5?20*L:(L<=10?30*L-50:50*L-250);
  const crystal=L>=20?Math.floor(L/20):0;
  return {gold:gold,crystal:crystal};
}
function seasonUpgrade(){
  const si=seasonInfo(), v7=loadV7();
  if(!si.unlocked){ petMsg('宠物 15 级解锁赛季技能～'); return false; }
  const cost=seasonCost(si.level);
  if(v7.coins<cost.gold){ petMsg('金币不够升级赛季技能～'); return false; }
  if(v7.crystals<cost.crystal){ petMsg('水晶不够升级赛季技能～'); return false; }
  v7.coins-=cost.gold; v7.crystals-=cost.crystal; saveV7(v7);
  const st=seasonLoad(); st.levels[si.id]=si.level+1; seasonSave(st);
  renderPet(); petMsg(si.skill+' 升到 '+st.levels[si.id]+' 级！');
  return true;
}
// 四技能数值：L<=30 用等差分档；L>30 降低成长斜率
function springHpPct(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  // v2.0.0 平衡调整：1-10级保留原表，11-30级放缓，30级=10%（原17%过强）
  if(L<=10) return 2+0.5*L;
  if(L<=30) return 7+0.15*(L-10);
  return 10+0.05*(L-30);
}
function summerReduce(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?0.25*L:7.5+0.03*(L-30);
}
function autumnRate(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  // v2.0.0 平衡调整：1-10级保留原表，11-30级提速，30级=50%（原12%过弱，测算后需50%才在300关后≈10%）
  if(L<=10) return 6+0.2*L;
  if(L<=30) return 8+2.1*(L-10);
  return 50+0.25*(L-30);
}
function winterBlueRate(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?4+0.1*L:7+0.03*(L-30);
}
function winterIceReduce(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?0.30+0.06*L:2.1+0.004*(L-30);
}
function seasonEffectText(id,level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(id==='spring') return '生命上限 +'+springHpPct(L).toFixed(1)+'%';
  if(id==='summer') return '每秒掉血 -'+summerReduce(L).toFixed(2);
  if(id==='autumn') return '黄条积累 = 蓝条的 '+autumnRate(L).toFixed(2)+'%，蓄满可锁血本题';
  if(id==='winter') return '蓝条积累 +'+winterBlueRate(L).toFixed(2)+'%，每次冰降低敌方加成 '+winterIceReduce(L).toFixed(3)+'%';
  return '';
}
// v1.2.0：心情值删除，衰减为空操作（保留调用点兼容）
function applyDailyDecay(v7,now){ return v7; }
// 金币结算：reached=达到关卡，start=本局起点，played=打的关数
// 未打满20关打折扣 n=(played/20)^2，基数取 max(reached, start+20)
// v8.0 平衡性调整：最终金币获取 ×4（v7.0 为 ×2，即最初表的 4 倍）
function calcCoinsEarned(reached,start,difficulty){
  const played=Math.max(0,reached-start);
  const base=Math.max(reached,start+20);
  const n=played>=20?1:Math.pow(played/20,2);
  const rate=(DIFF_CFG[difficulty]||DIFF_CFG.hard).coinRate;   // v2.2.0：困难1 / 普通0.5 / 简单0.15
  return Math.round(base*n*4*rate);
}
function addCoins(amount,now){
  const v7=applyDailyDecay(loadV7(),now);
  v7.coins+=amount;
  saveV7(v7);
  return v7;
}
/* v2.0.0 终极挑战结算：金币=普通模式÷3；水晶=floor(关卡/150)保底1（弃权/杀后台<150关不给） */
function ultCoinReward(stage){
  const k=Math.max(1,Math.floor(Number(stage)||1));
  return Math.round(calcCoinsEarned(k,1)/3);
}
function ultCrystalReward(stage,abandon){
  const k=Math.max(0,Math.floor(Number(stage)||0));
  if(abandon&&k<150) return 0;
  return Math.max(1,Math.floor(k/150));
}
function ultGrantRewards(stage,abandon){
  const coins=ultCoinReward(stage),crystals=ultCrystalReward(stage,abandon);
  if(coins>0) addCoins(coins);
  if(crystals>0){ const v7=loadV7(); v7.crystals+=crystals; saveV7(v7); }
  return {coins:coins,crystals:crystals};
}
// v8.0：8.0 版本后首次通关第40关及以后秘境关卡，每关发 1 把钥匙（每关仅一次）
// 独立于历史通关记录：以 keyClaimed 数组为准，旧玩家此前通关的关卡仍可领取
function claimSecretKey(level,now){
  if(!Number.isInteger(level)||level<40) return 0;
  const v7=applyDailyDecay(loadV7(),now);
  if(v7.keyClaimed.indexOf(level)>=0) return 0;
  v7.keyClaimed.push(level);
  v7.keys+=1;
  saveV7(v7);
  return 1;
}
// v1.2.0 技能改为按宠物等级：
// 减伤：12级起每秒-0.3，往上每2级多-0.3，最多3.0
function moodBurnReduction(level){
  if(level<12) return 0;
  return Math.min(3, Math.round((0.3+Math.floor((level-12)/2)*0.3)*10)/10);
}
// 不屈意志 20 级解锁、硬核护盾 30 级解锁
function hasSteadfast(level){ return level>=20; }   // 不屈意志：生命归零时5秒不死
function hasHardShield(level){ return level>=30; }  // 硬核护盾：每局首次挨刀免伤

/* ================= 历史记录与起点（按模式 + 难度分开） =================
   v2.2.0：困难沿用旧 key（兼容老存档），普通/简单各用独立 key；
   起点 = 该难度近 10 次最高值 - 起点回退（困难50 / 普通100 / 简单200）；
   勾选“从头开始”则固定从 1 关起且不做热身压缩。                      */
function histKey(mode,diff){
  const d=diff||currentDifficulty||'hard';
  return d==='hard'?HISTORY_KEY+'_'+mode:HISTORY_KEY+'_'+mode+'_'+d;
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

/* ================= 心算模式：数值规则 ================= */

// 加减法：关卡 -> 加数/被减数上限（答案不受限）
function getAddLimit(stage){
  if(stage<=5)  return 10;
  if(stage<=10) return 20;
  if(stage<=20) return 50;
  if(stage<=30) return 100;
  if(stage<=40) return 300;
  return 1000; // 41~50
}

// 乘法因数范围表（51关起）
const MUL_RANGES = [
  {from:51, to:60,  min:10,  max:20},
  {from:61, to:70,  min:10,  max:30},
  {from:71, to:80,  min:20,  max:50},
  {from:81, to:90,  min:30,  max:70},
  {from:91, to:100, min:40,  max:100},
  {from:101,to:110, min:100, max:200},
  {from:111,to:120, min:100, max:300},
  {from:121,to:130, min:200, max:500},
  {from:131,to:140, min:300, max:700},
  {from:141,to:150, min:400, max:1000}
];
// 151关起：每 50 关整体膨胀 10 倍（基准 400~1000），无上限
function getMulRange(stage){
  for(const r of MUL_RANGES){
    if(stage>=r.from && stage<=r.to) return {min:r.min,max:r.max};
  }
  const block = Math.floor((stage-151)/50)+1;      // 151~200 => 1
  const f = Math.pow(10,block);
  return {min:400*f, max:1000*f};
}

// 乘法因数：个位不为 0；个位为 5 的概率降为原来的 30%（减少70%）
function getMulFactor(min,max){
  const digits=[1,2,3,4,5,6,7,8,9];
  const weights=[1,1,1,1,0.3,1,1,1,1];
  const total=8.3;
  let r=Math.random()*total, d=9;
  for(let i=0;i<digits.length;i++){
    if(r<weights[i]){d=digits[i];break;}
    r-=weights[i];
  }
  let first = min + ((d - (min%10) + 10)%10);
  if(first>max) first-=10;
  if(first<min || first>max){
    let n,guard=0;
    do{
      n=getRandomInt(min,max);guard++;
    }while((n%10===0 || (n%10===5 && Math.random()<0.7)) && guard<1000);
    return n;
  }
  const count=Math.floor((max-first)/10)+1;
  return first + 10*getRandomInt(0,count-1);
}

/* ================= 分数 -> 百分位（心算 / 比大小） ================= */
const PERCENTILE_TABLE=[
  {score:0,       pct:0},
  {score:1360,    pct:20},
  {score:5720,    pct:30},
  {score:27440,   pct:40},
  {score:73160,   pct:45},
  {score:150880,  pct:48},
  {score:268600,  pct:49},
  {score:282880,  pct:50},
  {score:434320,  pct:65},
  {score:656040,  pct:85},
  {score:941760,  pct:95},
  {score:1300680, pct:98.8},
  {score:1737200, pct:99.7},
  {score:2883040, pct:99.88},
  {score:5404800, pct:99.95},
  {score:10000000,pct:99.99}
];
// v1.1.0：比大小结算也显示“超过多少%玩家”；其分段函数每个分数临界点都是心算的 2.3 倍
const COMPARE_PERCENTILE_TABLE=PERCENTILE_TABLE.map(x=>({score:Math.round(x.score*2.3),pct:x.pct}));
function percentileFromTable(userScore,t){
  if(userScore<=t[0].score) return 0;
  for(let i=1;i<t.length;i++){
    if(userScore<=t[i].score){
      const lo=t[i-1],hi=t[i];
      return lo.pct+(hi.pct-lo.pct)*(userScore-lo.score)/(hi.score-lo.score);
    }
  }
  return 99.99;
}
function calculatePercentile(userScore,mode){
  return percentileFromTable(userScore,mode==='compare'?COMPARE_PERCENTILE_TABLE:PERCENTILE_TABLE);
}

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

/* ================= DOM ================= */
const startScreen=document.getElementById('startScreen');
const gameScreen=document.getElementById('gameScreen');
const resultScreen=document.getElementById('resultScreen');
const modeCalc=document.getElementById('modeCalc');
const modeCompare=document.getElementById('modeCompare');
const modeEq=document.getElementById('modeEq');   // v2.3.0 解方程
const modeSys=document.getElementById('modeSys'); // v2.4.0 方程组
const quitBtn=document.getElementById('quitBtn');
const pauseBtn=document.getElementById('pauseBtn');
const pausePanel=document.getElementById('pausePanel');
const problemContainer=document.getElementById('problemContainer');
const resumeBtn=document.getElementById('resumeBtn');
const restartBtn=document.getElementById('restartBtn');
const backMenuBtn=document.getElementById('backMenuBtn');
const stageNum=document.getElementById('stageNum');
const lifeValue=document.getElementById('lifeValue');
const scoreValue=document.getElementById('scoreValue');
const problemText=document.getElementById('problemText');
const inputDisplay=document.getElementById('inputDisplay');
const timerText=document.getElementById('timerText');
const difficultyText=document.getElementById('difficultyText');
const lifeFill=document.getElementById('lifeFill');
const finalStage=document.getElementById('finalStage');
const finalScore=document.getElementById('finalScore');
const percentile=document.getElementById('percentile');
const percentileRow=document.getElementById('percentileRow');
const progressRow=document.getElementById('progressRow');
const progressFill=document.getElementById('progressFill');
const keyboard=document.getElementById('keyboard');
const starOverlay=document.getElementById('starOverlay');
const milestoneToast=document.getElementById('milestoneToast');

/* ================= v7.0 DOM 引用与渲染 ================= */
const coinValue=document.getElementById('coinValue');
const catBubble=document.getElementById('catBubble');
const PAUSE_NOTE='做完这题后再休息吧~';   // v2.2.7：点击暂停后的提示
const PRAISE_LINES=[
  '太棒啦！这题都难不住你～','好厉害，继续保持这个节奏！','你的大脑在发光诶 ✨',
  '干净利落，堪比数学家！','又对一题，猫咪为你鼓掌～','这速度，绝了！',
  '聪明如你，答案手到擒来！','连胜的感觉是不是超爽？','你又在进步了，真为你骄傲！',
  '完美！这就是最强大脑的实力！'
];
const FOCUS_LINES=[
  '哎呀，认真一点哦～','别急，看清楚再答。','失误啦，集中注意力！',
  '深呼吸，下一题稳住。','猫咪在看着你呢，仔细点～','粗心了，再专注一些！',
  '这题不难，再想想？','别慌，慢慢来就好。','打起精神，你可以的！','专心一点，答案就在眼前。'
];
function renderCoins(){
  if(!coinValue) return;
  try{
    const v7=loadV7();
    coinValue.textContent=v7.coins;
    const kv=document.getElementById('keyValue');
    if(kv) kv.textContent=v7.keys;
    const cv=document.getElementById('crystalValue');
    if(cv) cv.textContent=v7.crystals||0;
  }catch(e){ coinValue.textContent='0'; }
}
let catBubbleTimer=null;
function showCatBubble(text,cls){
  if(!catBubble) return;
  catBubble.textContent=text;
  catBubble.className='cat-bubble show'+(cls?' '+cls:'');
  clearTimeout(catBubbleTimer);
  AudioSys.voice('cat');                        // v2.5.0：猫咪说话语音
  catBubbleTimer=setTimeout(()=>catBubble.classList.remove('show'),2200);
}
function catPraise(){ showCatBubble(PRAISE_LINES[Math.floor(Math.random()*PRAISE_LINES.length)]); }
function catFocus(){ showCatBubble(FOCUS_LINES[Math.floor(Math.random()*FOCUS_LINES.length)]); }
/* v2.2.7：秘境/挑战的提示气泡从所点按钮冒出 */
let opTipTimer=null;
function showOpTip(btn,text){
  if(!btn) return;
  let tip=document.getElementById('opTip');
  if(!tip){ tip=document.createElement('div'); tip.id='opTip'; tip.className='op-tip'; document.body.appendChild(tip); }
  tip.textContent=text;
  tip.style.visibility='hidden';
  tip.classList.remove('below');
  tip.classList.add('show');
  const r=btn.getBoundingClientRect();
  const vw=document.documentElement.clientWidth||window.innerWidth;
  const bw=tip.offsetWidth, bh=tip.offsetHeight;
  let left=r.left+r.width/2-bw/2;
  left=Math.max(8,Math.min(Math.max(8,vw-bw-8),left));
  let top=r.top-bh-10;
  if(top<4){ top=r.bottom+10; tip.classList.add('below'); }
  tip.style.left=left+'px';
  tip.style.top=top+'px';
  tip.style.setProperty('--tip-x',Math.max(12,Math.min(bw-12,r.left+r.width/2-left))+'px');
  tip.style.visibility='';
  clearTimeout(opTipTimer);
  opTipTimer=setTimeout(()=>tip.classList.remove('show'),2200);
}

/* ================= 开始页装饰 ================= */
function initStartDecor(){
  const bg=document.getElementById('startDecor');
  if(!bg) return;
  bg.innerHTML='';
  const symbols=['+','−','×','÷','^','π','e','<','>','=','7','3','9','5','%'];
  for(let i=0;i<28;i++){
    const s=document.createElement('span');
    s.className='float-symbol';
    s.textContent=symbols[Math.floor(Math.random()*symbols.length)];
    s.style.left=(Math.random()*100)+'%';
    s.style.top=(Math.random()*100)+'%';
    s.style.fontSize=(14+Math.random()*26)+'px';
    s.style.animationDuration=(8+Math.random()*10)+'s';
    s.style.animationDelay=(-Math.random()*12)+'s';
    bg.appendChild(s);
  }
}

/* ================= 键盘 ================= */
function initKeyboard(){
  keyboard.innerHTML='';
  if(currentMode==='compare'){
    keyboard.className='keyboard keyboard-compare';
    const keys=[
      {text:'<',cls:'key-cmp'},{text:'=',cls:'key-cmp eq'},{text:'>',cls:'key-cmp'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+k.cls;
      b.textContent=k.text;
      b.addEventListener('click',()=>{
        if(!gameActive||answerLocked) return;
        currentInput=k.text;
        updateInputDisplay();
        checkAnswer();              // 点下即提交
      });
      keyboard.appendChild(b);
    });
  }else if(currentMode==='eq'){
    // v2.3.0 解方程：数字键盘 + 负号 / N/A
    keyboard.className='keyboard keyboard-eq';
    const keys=[
      {text:'1'},{text:'2'},{text:'3'},{text:'−',cls:'key-neg'},
      {text:'4'},{text:'5'},{text:'6'},{text:'N/A',cls:'key-na'},
      {text:'7'},{text:'8'},{text:'9'},{text:'删除',cls:'key-del'},
      {text:'0'},{text:'提交',cls:'key-submit'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+(k.cls||'');
      b.textContent=k.text;
      b.addEventListener('click',()=>handleEqKey(k.text));
      keyboard.appendChild(b);
    });
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：数字键盘 + 负号（无 N/A）
    keyboard.className='keyboard keyboard-sys';
    const keys=[
      {text:'1'},{text:'2'},{text:'3'},{text:'−',cls:'key-neg'},
      {text:'4'},{text:'5'},{text:'6'},{text:'删除',cls:'key-del'},
      {text:'7'},{text:'8'},{text:'9'},{text:'提交',cls:'key-submit'},
      {text:'0'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+(k.cls||'');
      b.textContent=k.text;
      b.addEventListener('click',()=>handleSysKey(k.text));
      keyboard.appendChild(b);
    });
  }else{
    keyboard.className='keyboard';
    const keys=[
      {text:'1',cls:''},{text:'2',cls:''},{text:'3',cls:''},
      {text:'4',cls:''},{text:'5',cls:''},{text:'6',cls:''},
      {text:'7',cls:''},{text:'8',cls:''},{text:'9',cls:''},
      {text:'删除',cls:'key-del'},{text:'0',cls:''},{text:'提交',cls:'key-submit'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+k.cls;
      b.textContent=k.text;
      b.addEventListener('click',()=>handleCalcKey(k.text));
      keyboard.appendChild(b);
    });
  }
}
function handleCalcKey(key){
  if(!gameActive||answerLocked) return;
  if(key==='删除') currentInput=currentInput.slice(0,-1);
  else if(key==='提交'){ checkAnswer(); return; }
  else currentInput+=key;   // 已取消 14 位上限
  updateInputDisplay();
}
function updateInputDisplay(){ inputDisplay.textContent=currentInput||' '; }
/* v2.3.0 解方程：多答题框输入 */
function eqRenderBoxes(){
  const wrap=document.getElementById('eqBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  eqInputs.forEach((v,i)=>{
    const d=document.createElement('div');
    d.className='eq-box'+(i===eqSel?' sel':'')+(v==='N/A'?' na':'');
    d.textContent=v;
    d.addEventListener('click',()=>{ if(!gameActive||answerLocked) return; eqSel=i; eqRenderBoxes(); });
    wrap.appendChild(d);
  });
}
function eqNextEmpty(i){
  for(let d=1;d<=eqInputs.length;d++){
    const j=(i+d)%eqInputs.length;
    if(eqInputs[j]==='') return j;
  }
  return i;
}
function handleEqKey(key){
  if(!gameActive||answerLocked) return;
  const i=eqSel;
  if(key==='删除'){
    eqInputs[i]= eqInputs[i]==='N/A' ? '' : eqInputs[i].slice(0,-1);
  }else if(key==='提交'){
    checkAnswer(); return;
  }else if(key==='N/A'){
    if(eqInputs[i]!=='') return;                 // 仅空框可输入 N/A
    eqInputs[i]='N/A';
    eqSel=eqNextEmpty(i);                        // 填完自动跳到下一个空框
  }else if(key==='−'){                           // 负号：切换当前框正负
    if(eqInputs[i]==='N/A') return;
    eqInputs[i]= eqInputs[i].charAt(0)==='-' ? eqInputs[i].slice(1) : '-'+eqInputs[i];
  }else{                                         // 数字
    if(eqInputs[i]==='N/A') return;
    if(eqInputs[i].replace('-','').length>=7) return;
    eqInputs[i]+=key;
  }
  eqRenderBoxes();
}
/* v2.4.0 方程组：n 个「未知数 = 」答题框 */
function sysRenderBoxes(){
  const wrap=document.getElementById('sysBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  sysInputs.forEach((v,i)=>{
    const d=document.createElement('div');
    d.className='sys-box'+(i===sysSel?' sel':'');
    const lab=document.createElement('span');
    lab.className='sys-label';
    lab.textContent=sysVars[i]+' = ';
    const val=document.createElement('span');
    val.className='sys-val';
    val.textContent=v||' ';
    d.appendChild(lab);d.appendChild(val);
    d.addEventListener('click',()=>{ if(!gameActive||answerLocked) return; sysSel=i; sysRenderBoxes(); });
    wrap.appendChild(d);
  });
}
function handleSysKey(key){
  if(!gameActive||answerLocked) return;
  const i=sysSel;
  if(key==='删除') sysInputs[i]=sysInputs[i].slice(0,-1);
  else if(key==='提交'){ checkAnswer(); return; }
  else if(key==='−'){
    sysInputs[i]=sysInputs[i].charAt(0)==='-' ? sysInputs[i].slice(1) : '-'+sysInputs[i];
  }else{
    if(sysInputs[i].replace('-','').length>=6) return;
    sysInputs[i]+=key;
  }
  sysRenderBoxes();
}

/* ================= 流程控制 ================= */
/* v2.2.0 一般模式进入前先弹难度选择 */
function diffSelectClose(){ const m=document.getElementById('diffModal'); if(m) m.style.display='none'; }
function diffSelectOpen(mode){
  currentMode=mode;
  pendingDiffMode=mode;
  const title=document.getElementById('diffModalTitle');
  if(title) title.textContent=(mode==='calc'?'心算':mode==='eq'?'解方程':mode==='sys'?'方程组':'比大小')+' · 选择难度';
  const cb=document.getElementById('diffFromStart');   // 每次进入都默认不勾选，避免静默继承上一局
  if(cb) cb.checked=false;
  // v2.5.0：两种方程模式不再提供简单档（小学生不易上手）
  const eqLike=(mode==='eq'||mode==='sys');
  const easyOpt=document.querySelector('#diffOptions .diff-option[data-diff="easy"]');
  if(easyOpt) easyOpt.style.display=eqLike?'none':'';
  if(eqLike && pickedDifficulty==='easy') diffPick('normal');
  const m=document.getElementById('diffModal');
  if(m) m.style.display='flex';
}
let pendingDiffMode='calc';
let pickedDifficulty='hard';
function diffPick(d){
  pickedDifficulty=d;
  document.querySelectorAll('#diffOptions .diff-option').forEach(el=>{
    el.classList.toggle('active',el.getAttribute('data-diff')===d);
  });
}
modeCalc.addEventListener('click',()=>diffSelectOpen('calc'));
modeCompare.addEventListener('click',()=>diffSelectOpen('compare'));
if(modeEq) modeEq.addEventListener('click',()=>diffSelectOpen('eq'));   // v2.3.0
if(modeSys) modeSys.addEventListener('click',()=>diffSelectOpen('sys')); // v2.4.0
function initDiffModal(){
  document.querySelectorAll('#diffOptions .diff-option').forEach(el=>{
    el.addEventListener('click',()=>diffPick(el.getAttribute('data-diff')));
  });
  const startBtn=document.getElementById('diffStartBtn');
  if(startBtn) startBtn.addEventListener('click',()=>{
    currentDifficulty=pickedDifficulty||'hard';
    const cb=document.getElementById('diffFromStart');
    fromStartRun=!!(cb&&cb.checked);
    diffSelectClose();
    enterGame(pendingDiffMode);
  });
  const cancelBtn=document.getElementById('diffCancelBtn');
  if(cancelBtn) cancelBtn.addEventListener('click',diffSelectClose);
}
window.addEventListener('DOMContentLoaded',initDiffModal);
function enterGame(mode){
  currentMode=mode;
  startScreen.style.display='none';
  gameScreen.style.display='flex';
  initGame();
}
restartBtn.addEventListener('click',()=>{
  resultScreen.style.display='none';
  gameScreen.style.display='flex';
  initGame();                              // 直接再来一局（同模式）
});
backMenuBtn.addEventListener('click',()=>{
  AudioSys.music('');                              // v2.5.0：回主菜单停音乐
  resultScreen.style.display='none';
  startScreen.style.display='flex';
  initStartDecor();
  renderCoins();
});

/* ---------- 中途退出：连点两下才退，防误触 ---------- */
let quitArmed=false, quitArmTimer=null;
function resetQuitBtn(){
  quitArmed=false;
  clearTimeout(quitArmTimer);
  quitBtn.classList.remove('armed');
  quitBtn.textContent='✕ 退出';
  quitBtn.style.display='none';   // v2.5.0：退出并入 ⏸️ 键
}
quitBtn.addEventListener('click',()=>{
  if(!gameActive) return;
  if(!quitArmed){
    quitArmed=true;
    quitBtn.classList.add('armed');
    quitBtn.textContent='再点一次退出';
    quitArmTimer=setTimeout(resetQuitBtn,1800);   // 1.8 秒内不点第二下则取消
  }else{
    resetQuitBtn();
    performQuit();
  }
});
/* ---------- v1.1.0 两段式暂停：首点变黄待生效，切下一题时才真暂停 ---------- */
let pauseArmed=false, pauseActive=false, pauseImmediate=false, pauseLifeBefore=0;
function resetPauseBtn(){
  pauseArmed=false;
  if(pauseBtn){ pauseBtn.classList.remove('armed'); pauseBtn.style.display=''; }
}
function resetPauseAll(){
  resetPauseBtn();
  pauseActive=false; pauseImmediate=false;
  if(pausePanel) pausePanel.style.display='none';
  if(problemContainer) problemContainer.style.display='';
  if(keyboard) keyboard.style.display='';
  if(quitBtn) quitBtn.style.display='none';
}
/* v2.5.0：⏸️ 连点 5 下直接退出（立即暂停开启时 / 终极挑战除外） */
let pauseTapCount=0,pauseTapTime=0;
if(pauseBtn) pauseBtn.addEventListener('click',()=>{
  if(!gameActive||pauseActive) return;
  const now=Date.now();
  if(now-pauseTapTime>1400) pauseTapCount=0;
  pauseTapTime=now; pauseTapCount++;
  if(pauseTapCount>=5 && !settings.pauseNow && currentMode!=='ult'){
    pauseTapCount=0; performQuit(); return;
  }
  if(settings.pauseNow){ applyPause(true); return; }
  if(!pauseArmed){
    pauseArmed=true;                       // 只变黄，不立即暂停
    pauseBtn.classList.add('armed');
    showCatBubble(PAUSE_NOTE,'pause-note'); // v2.2.7：蓝色提示
  }else{
    resetPauseBtn();                        // 变黄未生效时再点 = 取消
  }
});
function applyPause(force){
  if(pauseActive||(!pauseArmed&&!force)) return;
  pauseImmediate=!!force;
  pauseLifeBefore=life;
  resetPauseBtn();
  pauseActive=true;
  gameActive=false;                        // 停扣血/停计时/停判题
  clearInterval(lifeInterval); lifeInterval=null;
  Guard.onGameEnd();                       // 停心跳与离开补扣
  if(problemContainer) problemContainer.style.display='none';
  if(keyboard) keyboard.style.display='none';
  if(quitBtn) quitBtn.style.display='none';
  if(pauseBtn) pauseBtn.style.display='none';
  if(pausePanel) pausePanel.style.display='flex';
  const hint=document.querySelector('#pausePanel .pause-hint');
  if(hint) hint.textContent=settings.pauseNow
    ? '生命已停止流逝，继续后回到本题（按关卡扣血）'
    : '生命已停止流逝，继续后从下一题开始';
}
function resumeGame(){
  if(!pauseActive) return;
  pauseActive=false;
  if(pausePanel) pausePanel.style.display='none';
  if(problemContainer) problemContainer.style.display='';
  if(keyboard) keyboard.style.display='';
  if(quitBtn) quitBtn.style.display='none';   // v2.5.0：退出已并入 ⏸️
  if(pauseBtn) pauseBtn.style.display='';
  // v2.5.0：立即暂停——回到同一关同一题，并按困难档扣血（0.125k%，封顶25%，保底1%）
  const keepProblem=(pauseImmediate && settings.pauseNow);
  if(keepProblem){
    const beforePct=pauseLifeBefore/MAX_LIFE*100;
    if(beforePct>=1){
      const pct=Math.min(25,0.125*currentStage);
      life=Math.max(MAX_LIFE*0.01,pauseLifeBefore-MAX_LIFE*pct/100);
      if(lifeFill) lifeFill.style.width=(life/MAX_LIFE*100)+'%';
      if(lifeValue) lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
    }
  }
  pauseImmediate=false;
  gameActive=true;
  problemText.style.color='#ffeb3b';
  if(!keepProblem) generateProblem();   // 两段式：显示刚拦下的下一题
  else updateInputDisplay();            // 立即暂停：原题原样继续
  answerLocked=false;
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);
  startTime=Date.now();updateTimer();
}
if(resumeBtn) resumeBtn.addEventListener('click',resumeGame);
const pauseQuitBtn=document.getElementById('pauseQuitBtn');
if(pauseQuitBtn) pauseQuitBtn.addEventListener('click',performQuit); // v2.2.7：暂停中也能退出

function performQuit(){
  gameActive=false;
  AudioSys.music('');                              // v2.5.0：退出停音乐
  clearInterval(lifeInterval);
  resetPauseAll();
  // 中途退出：仅当到达关卡 ≥ 该模式近10局最高的 85% 才记入，否则作废
  const hist=loadHistory(currentMode,currentDifficulty);
  const best=hist.length?Math.max.apply(null,hist):0;
  const reached=currentStage;
  if(best===0 || reached>=best*0.85){
    hist.push(reached);
    while(hist.length>HISTORY_SIZE) hist.shift();
    saveHistory(currentMode,hist,currentDifficulty);
  }
  // v7.0 中途退出同样结算金币（按同一公式）；v2.2.0 乘难度倍率
  const earned=calcCoinsEarned(reached,startStage,currentDifficulty);
  addCoins(earned);
  quitBtn.style.display='none';
  if(pauseBtn) pauseBtn.style.display='none';
  gameScreen.style.display='none';
  startScreen.style.display='flex';
  initStartDecor();
  renderCoins();
}

function initGame(){
  startStage=computeStartStage(currentMode,currentDifficulty,fromStartRun);
  currentStage=startStage;
  // 被跳过的关卡全按满分算（0错、0秒）：分数与连击都延续
  score=skippedScore(startStage);
  streak=startStage-1;
  wrongStreak=0;             // v8.7：每局重置连续错误数
  life=MAX_LIFE;currentInput="";answerLocked=false;gameActive=true;
  noSpecialCount=0;
  noDoubleExpCount=0;
  resetQuitBtn();
  resetPauseAll();
  updateUI();generateProblem();initKeyboard();
  showCatBubble('欢迎回来，先热身一下吧，已为你定制合适的难度');   // v2.1.0：每局第一题猫咪迎新
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);   // 每 0.25 秒扣 1/3；v1.1.0 分屏时×4
  AudioSys.music(currentMode);                    // v2.5.0：各模式不同背景音乐
  startTime=Date.now();updateTimer();
}
function decreaseLife(mult){
  if(!gameActive) return;
  mult=mult||1;                                   // 默认1，兼容历史直调
  life=Math.max(0,life-(1/3)*mult);
  lifeFill.style.width=(life/MAX_LIFE*100)+'%';
  lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
  if(life<=0) endGame();
}
function updateTimer(){
  if(!gameActive) return;
  timerText.textContent='用时: '+((Date.now()-startTime)/1000).toFixed(1)+'秒';
  setTimeout(updateTimer,100);
}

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
    dStage=bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS);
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
    dStage=bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS);
    generateCompare(dStage,dStage);
  }
  if(currentMode==='eq'){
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

/* ================= 判题 ================= */
function checkAnswer(){
  if(!gameActive || answerLocked) return;
  if(currentMode!=='eq' && currentMode!=='sys' && currentInput==="") return;   // 空输入直接忽略，防止连点重复判题（解方程/方程组走答题框）
  const elapsed=(Date.now()-startTime)/1000;
  let correct;
  if(currentMode==='calc'){
    let u;
    try{ u=BigInt(currentInput); }catch(e){ return; }
    correct=(u===currentAnswer);
  }else if(currentMode==='eq'){
    // v2.3.3：每个数字框填一个整数解，某解可填 1~重数 次（重根=两个相同的解），其余框 N/A；顺序无关
    if(eqInputs.some(v=>v==='')) return;
    const nums=[];
    for(const v of eqInputs){
      if(v==='N/A') continue;
      if(!/^-?\d+$/.test(v)) return;            // 只有负号等无效内容不判
      nums.push(parseInt(v,10));
    }
    if(nums.length>eqInputs.length){ correct=false; }
    else{
      const cnt={};
      let bad=false;
      for(const v of nums){
        cnt[v]=(cnt[v]||0)+1;
        if(!eqRootMult[v] || cnt[v]>eqRootMult[v]) bad=true;   // 非解 / 填得比重数还多
      }
      for(const r of eqRoots) if(!cnt[r]) bad=true;            // 每个不同的解至少要填一次
      correct=!bad;
    }
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：n 个框与未知数一一对应，逐个填整数解
    if(sysInputs.length!==sysSol.length) return;
    if(sysInputs.some(v=>!/^-?\d+$/.test(v))) return;   // 空框 / 只有负号不判
    correct=sysInputs.every((v,i)=>parseInt(v,10)===sysSol[i]);
  }else{
    correct=(currentInput===currentAnswer);  // '<' '=' '>'
  }

  if(correct){
    answerLocked=true;                       // 立刻上锁，防止连点重复得分/回血
    streak++;
    wrongStreak=0;                           // v8.7：答对清零连续错误数
    life=Math.min(MAX_LIFE,life+40/3);
    const a=currentStage;
    const b=Math.max(15,streak+20);
    const c=Math.ceil((5-elapsed*0.2)*10)/10;
    score+=Math.ceil(a*b*c);
    currentStage++;

    const passed=currentStage-1;
    if(passed%10===0){
      spawnStars();
      showMilestone('第 '+passed+' 关达成 ✦');
    }
    if(passed%5===0) catPraise();                // v1.1.0：猫咪鼓励从每10关改为每5关

    problemText.style.color='#4caf50';
    if(typeof debugFastMode!=='undefined' && debugFastMode){
      problemText.style.color='#ffeb3b';
      generateProblem();
      answerLocked=false;                    // v2.2.4 控制台：跳过切题动画延迟
    }else{
      setTimeout(()=>{
        if(pauseArmed){ applyPause(); return; } // v1.1.0：切下一题瞬间才真正暂停，不提前透题
        problemText.style.color='#ffeb3b';
        generateProblem();
        answerLocked=false;                    // 新题就绪后解锁
      },300);
    }
  }else{
    streak-=2;
    wrongStreak++;                             // v8.7：连续错误数+1（答对时清零）
    AudioSys.sfx('knife');                      // v2.5.0：挨刀音效
    catFocus();                                // 答错时猫咪冒提醒气泡
    if(currentMode==='compare'){
      // 比大小：答错立即进下一关（本题 0 分），上锁防连点误触
      // v8.7：扣血百分比 = 8 + 关卡数÷40 + 连续错误数×3（%），扣血 = MAX_LIFE × 该百分比 ÷ 100
      const lossPct=8 + currentStage/40 + wrongStreak*3;
      life=Math.max(0,life-MAX_LIFE*lossPct/100);
      currentInput="";updateInputDisplay();
      if(life<=0){endGame();return;}        // 本题未通过，关号不增加
      currentStage++;
      problemText.style.color='#f44336';
      answerLocked=true;
      if(typeof debugFastMode!=='undefined' && debugFastMode){
        problemText.style.color='#ffeb3b';
        generateProblem();
        answerLocked=false;
      }else{
        setTimeout(()=>{
          if(pauseArmed){ applyPause(); return; } // v1.1.0：比大小答错切题时同样先拦截
          problemText.style.color='#ffeb3b';
          generateProblem();
          answerLocked=false;
        },280);
      }
    }else{
      life=Math.max(0,life-3);
      if(currentMode==='eq'){
        // v2.3.0 解方程：答错血量同心算，框全清空但不进下一题
        eqInputs=eqInputs.map(()=>'' );
        eqSel=0;
        eqRenderBoxes();
      }else if(currentMode==='sys'){
        // v2.4.0 方程组：答错同心算扣血，框全清空但不进下一题
        sysInputs=sysInputs.map(()=>'' );
        sysSel=0;
        sysRenderBoxes();
      }
      currentInput="";updateInputDisplay();
      problemText.style.color='#f44336';
      setTimeout(()=>{problemText.style.color='#ffeb3b';},300);
      if(life<=0){endGame();return;}
    }
  }
  updateUI();
}

function updateUI(){
  stageNum.textContent=currentStage;
  lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
  lifeFill.style.width=(life/MAX_LIFE*100)+'%';
  scoreValue.textContent=Math.round(score);
}

/* ================= 特效 ================= */
function spawnStars(){
  const count=34;
  for(let i=0;i<count;i++){
    const s=document.createElement('div');
    s.className='star-particle';
    s.textContent=Math.random()<0.65?'★':'✦';
    const edge=Math.floor(Math.random()*4);
    if(edge===0){s.style.left=(Math.random()*100)+'%';s.style.top='0%';}
    else if(edge===1){s.style.left=(Math.random()*100)+'%';s.style.top='98%';}
    else if(edge===2){s.style.left='0%';s.style.top=(Math.random()*100)+'%';}
    else{s.style.left='98%';s.style.top=(Math.random()*100)+'%';}
    s.style.fontSize=(14+Math.random()*22)+'px';
    s.style.animationDelay=(Math.random()*0.35)+'s';
    starOverlay.appendChild(s);
    AudioSys.sfx('star');                       // v2.5.0：边缘星光音效
    setTimeout(()=>s.remove(),2600);
  }
}
function showMilestone(text){
  milestoneToast.textContent=text;
  milestoneToast.classList.add('show');
  clearTimeout(showMilestone._t);
  showMilestone._t=setTimeout(()=>milestoneToast.classList.remove('show'),1800);
}

/* ================= 结束 ================= */
let resultActionsTimer=null;
function endGame(){
  gameActive=false;
  clearInterval(lifeInterval);
  resetPauseAll();
  Guard.onGameEnd();                       // v1.1.0：清除防外挂活跃标记
  recordStage();                           // 记录本次到达关卡，供下局计算起点（按模式）
  finalStage.textContent=currentStage-1;
  finalScore.textContent=Math.round(score);
  // v7.0 金币结算：达到关卡 currentStage，本局起点 startStage
  const reached=currentStage;
  const earned=calcCoinsEarned(reached,startStage,currentDifficulty);
  addCoins(earned);
  renderCoins();
  const coinEarnedEl=document.getElementById('coinEarned');
  if(coinEarnedEl) coinEarnedEl.textContent=earned;
  // v2.2.0：结算显示所玩难度；仅困难模式显示“超过多少%玩家”
  const diffLabel=document.getElementById('resultDifficulty');
  if(diffLabel) diffLabel.textContent='本次难度：'+(DIFF_CFG[currentDifficulty]||DIFF_CFG.hard).name+'模式';
  const isHard=currentDifficulty==='hard' && currentMode!=='eq' && currentMode!=='sys';   // v2.3.0/v2.4.0 解方程/方程组暂不支持查看超过百分比
  percentileRow.style.display=isHard?'':'none';
  progressRow.style.display=isHard?'':'none';
  if(isHard){
    const pct=calculatePercentile(score,currentMode);
    percentile.textContent=pct.toFixed(2);
    progressFill.style.width=pct+'%';
  }
  gameScreen.style.display='none';
  resultScreen.style.display='flex';
  // v2.1.0：死亡后 1 秒内不显示“再来一局 / 返回”，防极限答题时误触返回丢分
  const actions=document.getElementById('resultActions');
  if(actions){
    actions.style.visibility='hidden';
    actions.style.pointerEvents='none';
    clearTimeout(resultActionsTimer);
    resultActionsTimer=setTimeout(()=>{
      if(resultScreen.style.display==='flex'){
        actions.style.visibility='';
        actions.style.pointerEvents='';
      }
    },1000);
  }
}

/* ================= 工具 ================= */
function getRandomInt(min,max){return Math.floor(Math.random()*(max-min+1))+min;}

/* ================================================================
   秘境挑战 · 出题引擎（纯逻辑，不依赖 DOM）
   ================================================================ */
// 敌方血量加成表 [关卡] = 血量加成%；1-5 关 0。血量加成规则不变。
const SECRET_BONUS_TABLE={
  6:10,7:20,8:30,9:40,10:50,
  11:70,12:90,13:110,14:130,15:150,
  16:165,17:182,18:200,19:220,20:242,
  21:266,22:293,23:322,24:354,25:389,
  26:428,27:471,28:518,29:570,30:627,
  31:690,32:759,33:835,34:919,35:1011,
  36:1112,37:1223,38:1345,39:1480,40:1628,41:1791
};
// 伤害加成：1-5关 0；6-30关 = 血量加成的1/10向下取整；31/32/33/34 = 70/80/90/100；35关起每关+20，封顶400
function secretDmgBonus(k){
  if(k<=5) return 0;
  if(k<=30) return Math.floor((SECRET_BONUS_TABLE[k]||0)/10);
  if(k<=34) return [70,80,90,100][k-31];
  return Math.min(400, 100+(k-34)*20);
}
function secretBonuses(k){
  let hp;
  if(k<=5) hp=0;
  else if(k<=41) hp=SECRET_BONUS_TABLE[k]||0;
  else { hp=1791; for(let i=42;i<=k;i++) hp=Math.min(3900,Math.round(hp*1.04)); }
  return {hp:hp,dmg:secretDmgBonus(k)};        // 血量上限 3900%，伤害上限 400%
}
// 第 k 关第 i 题的隐藏分：前20题 k,2k,…,20k；之后每题 +max(1,floor(0.3k))
function secretHiddenScore(k,i){
  const step=Math.max(1,Math.floor(0.3*k));
  return i<=20 ? i*k : 20*k+(i-20)*step;
}
// 隐藏分 → 答案数值上限
function secretAnswerCap(h){
  const bands=[
    [10,10],[25,20],[50,50],[100,100],[150,200],[200,300],[250,500],
    [300,700],[350,1000],[400,1500],[500,2000],[600,2800],[700,4000],
    [800,6000],[900,8000],[1000,10000],[1150,15000],[1300,25000],
    [1500,40000],[1750,65000],[2000,100000],[2250,200000],
    [2500,400000],[2750,800000]
  ];
  for(const b of bands) if(h<=b[0]) return b[1];
  return 800000*Math.pow(2,Math.floor((h-2501)/250));  // 每多 250 翻一倍
}
// 隐藏分 → 可用题型（①~⑦）
function secretAllowedTypes(h){
  if(h<=200) return [1];
  if(h<=500) return [1,2,3];
  if(h<=1000) return [2,3,4,6];
  return [2,3,5,7];
}
function secretDigitAt(n,p){ return Math.floor(Math.round(Math.abs(n))/Math.pow(10,p))%10; }
function secretDigitName(p){ return ['个','十','百','千','万','十万','百万'][p]||('10^'+p); }
function secretReplaceDigit(n,pos,d){
  const pow=Math.pow(10,pos);
  return n-(secretDigitAt(n,pos)*pow)+d*pow;
}
function secretFireNumber(n,pos){
  const pow=Math.pow(10,pos);
  const high=Math.floor(n/(pow*10));
  const low=n%pow;
  // 省略前导零：最高位被遮时直接以🔥开头，避免 0🔥6 这类难看显示
  const head=high>0?String(high):'';
  const tail=pos>0?String(low).padStart(pos,'0'):'';
  return head+'🔥'+tail;
}
// 特殊题：枚举被遮住那一位 0-9 的所有答案，挑 1-4 条"答案某位是几"提示，保证唯一
function secretGreedHints(ans,list){
  const minD=String(Math.min.apply(null,list.map(x=>x.ans))).length;
  const pos=[];
  for(let p=0;p<minD;p++) pos.push(p);
  for(let i=pos.length-1;i>0;i--){ const j=getRandomInt(0,i); const t=pos[i];pos[i]=pos[j];pos[j]=t; }
  let cands=list.slice();
  const chosen=[];
  while(cands.length>1 && chosen.length<4){
    let best=null,bestRemain=Infinity;
    for(const p of pos){
      if(chosen.some(c=>c.p===p)) continue;
      const v=secretDigitAt(ans,p);
      const remain=cands.filter(c=>secretDigitAt(c.ans,p)===v);
      if(remain.length<cands.length && remain.length<bestRemain){ best={p:p,v:v}; bestRemain=remain.length; }
    }
    if(!best) return null;
    chosen.push(best);
    cands=cands.filter(c=>secretDigitAt(c.ans,best.p)===best.v);
  }
  if(cands.length!==1 || cands[0].ans!==ans) return null;
  return chosen.sort((a,b)=>b.p-a.p);
}
function secretFactorPairs(V){
  const out=[];
  for(let i=2;i*i<=V;i++) if(V%i===0) out.push([i,V/i]);
  return out;
}
// 构造一道特殊数题，返回 {text,hints,answer} 或 null
// 隐藏位在 0(个)/1(十)/2(百) 中随机，让🔥不只出现在个位
function secretMakeSpecial(type,floor,cap){
  for(let attempt=0;attempt<900;attempt++){
    const V=getRandomInt(floor,cap);
    let a,b,c,text,calc,target,POS;
    if(type===4){
      if(V<12) continue;
      b=getRandomInt(10,Math.min(999,V-1)); a=V-b;
      if(a<1) continue;
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' + '+secretFireNumber(b,POS);
      calc=d=>a+secretReplaceDigit(b,POS,d);
    }else if(type===5){
      const pairs=secretFactorPairs(V).filter(p=>p.some(x=>x>=10));
      if(!pairs.length) continue;
      const pr=pairs[getRandomInt(0,pairs.length-1)];
      a=pr[0]; b=pr[1];
      if(b<10){ const t=a;a=b;b=t; }
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' × '+secretFireNumber(b,POS);
      calc=d=>a*secretReplaceDigit(b,POS,d);
    }else if(type===6){
      if(V<14) continue;
      c=getRandomInt(10,Math.min(999,V-4));
      const pairs=secretFactorPairs(V-c);
      if(!pairs.length) continue;
      const pr=pairs[getRandomInt(0,pairs.length-1)];
      a=pr[0]; b=pr[1];
      target=c; POS=getRandomInt(0,String(c).length-1);
      text=a+' × '+b+' + '+secretFireNumber(c,POS);
      calc=d=>a*b+secretReplaceDigit(c,POS,d);
    }else{ // type 7
      b=getRandomInt(10,Math.min(999,Math.floor((V-1)/2)));
      if(b<10) continue;
      const aMax=Math.floor((V-1)/b);
      if(aMax<2) continue;
      a=getRandomInt(2,aMax); c=V-a*b;
      if(c<1) continue;
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' × '+secretFireNumber(b,POS)+' + '+c;
      calc=d=>a*secretReplaceDigit(b,POS,d)+c;
    }
    const map={};
    const originalDigit=secretDigitAt(target,POS);
    for(let d=0;d<=9;d++){ const v=calc(d); map[v]=(map[v]||0)+1; }
    const list=Object.keys(map).map(Number);
    if(list.length<2) continue;
    const ans=calc(originalDigit);
    if(ans<floor*0.5||ans>cap*2) continue;
    const hints=secretGreedHints(ans,list.map(x=>({ans:x})));
    if(!hints) continue;
    return {text:text,hints:hints,answer:ans,special:true};
  }
  return null;
}
// 生成一道秘境题。noSpecialCount 为"连续未出特殊数"计数，会被原地更新。
function generateSecretProblem(k,i,noSpecialState){
  const h=secretHiddenScore(k,i);
  const capBase=secretAnswerCap(h);
  const floorBase=Math.max(1,Math.round(capBase*0.3));
  const wantSpecialCheck=h>=501;
  let wantSpecial=false;
  if(wantSpecialCheck){
    wantSpecial=(noSpecialState.v>=2)||Math.random()<0.4;
  }
  let types=secretAllowedTypes(h);
  const specialTypes=types.filter(t=>t===4||t===5||t===6||t===7);
  if(wantSpecial && specialTypes.length) types=specialTypes;
  else wantSpecial=false;
  const type=types[getRandomInt(0,types.length-1)];
  const cap=capBase;
  const floor=Math.max(1,Math.round(cap*0.3));
  let q=null;
  if(wantSpecial){
    // 依次尝试全部可用特殊题型（优先提示更容易唯一的加法/加乘型），
    // 保证「连续两题未出则下一题必出」不会因某一种题型构造失败而落空。
    const order=specialTypes.slice().sort((a,b)=>{
      const rank=x=>(x===4||x===6)?0:1;
      return rank(a)-rank(b);
    });
    for(const st of order){
      // ④⑥ 特殊数位于加数位置，遮任意位后候选仍集中，上限放宽到 0.4；⑤⑦ 维持 0.1
      const ratio=(st===4||st===6)?0.4:0.1;
      const spCap=Math.max(10,Math.round(capBase*ratio));
      const spFloor=Math.max(1,Math.round(spCap*0.3));
      q=secretMakeSpecial(st,spFloor,spCap);
      if(q){ noSpecialState.v=0; return q; }
    }
    // 所有特殊题型均失败：退回普通题，保底计数保留，下一题继续强制
    types=secretAllowedTypes(h);
  }
  if(noSpecialState.v!==undefined && wantSpecialCheck && !wantSpecial) noSpecialState.v++;
  const t2=types[getRandomInt(0,types.length-1)];
  const V=getRandomInt(floor,cap);
  if(t2===1){
    const a=getRandomInt(1,V-1);
    q={text:a+' + '+(V-a),hints:null,answer:V,special:false};
  }else if(t2===2){
    let pairs=secretFactorPairs(V);
    if(!pairs.length){ q={text:'2 × '+Math.round(V/2),hints:null,answer:2*Math.round(V/2),special:false}; }
    else{ const pr=pairs[getRandomInt(0,pairs.length-1)]; q={text:pr[0]+' × '+pr[1],hints:null,answer:V,special:false}; }
  }else{ // t2 === 3
    let a=2,b=2,c=V-4;
    for(let z=0;z<200;z++){
      a=getRandomInt(2,Math.max(2,Math.floor(Math.sqrt(V))+2));
      b=getRandomInt(2,Math.max(2,Math.floor(V/a)));
      c=V-a*b;
      if(c>=1) break;
    }
    if(c<1){ a=2;b=2;c=V-4; }
    q={text:a+' × '+b+' + '+c,hints:null,answer:V,special:false};
  }
  return q;
}
// 关卡分数线：need=全对所需题数；最低分=全对且被动掉血到丝血；满分=每题5秒
function secretStarLines(k){
  const b=secretBonuses(k);
  const enemyHP=Math.round(1000*(1+b.hp/100));
  const need=Math.ceil(enemyHP/500);
  const mul=1+b.dmg/100;
  const tMin=(1000+250*need-1)/(5*mul*need);
  const minScore=need*1000/(3+tMin);
  const maxScore=need*125;
  return {enemyHP:enemyHP,need:need,minScore:minScore,twoScore:(minScore+maxScore)/2,maxScore:maxScore,bonus:b};
}

document.addEventListener('keydown',(e)=>{
  if(!gameActive||answerLocked) return;
  const k=e.key;
  if(currentMode==='compare'){
    if(k==='<'||k==='='||k==='>'){ e.preventDefault(); currentInput=k; updateInputDisplay(); checkAnswer(); }
  }else if(currentMode==='eq'){
    // v2.3.0 解方程：数字/负号/N(n)/Backspace/Enter
    if(k>='0'&&k<='9') handleEqKey(k);
    else if(k==='-') handleEqKey('−');
    else if(k==='n'||k==='N') handleEqKey('N/A');
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleEqKey('删除');}
    else if(k==='Enter') handleEqKey('提交');
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：数字/负号/Backspace/Enter（无 N/A）
    if(k>='0'&&k<='9') handleSysKey(k);
    else if(k==='-'||k==='−') handleSysKey('−');
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleSysKey('删除');}
    else if(k==='Enter') handleSysKey('提交');
  }else{
    if(k>='0'&&k<='9') handleCalcKey(k);
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleCalcKey('删除');}
    else if(k==='Enter') handleCalcKey('提交');
  }
});

/* ================= 秘境挑战 · 战斗系统 ================= */
const SECRET_SAVE_KEY='mathbrain_secret_v1';
const SECRET_INIT_LEVEL=40;   // v1.2.0：新用户只显示1-40关，通关最后一关解锁下一关，无上限
const sec={
  select:document.getElementById('secretSelectScreen'),
  battle:document.getElementById('secretBattleScreen'),
  result:document.getElementById('secretResultScreen'),
  grid:document.getElementById('secretGrid'),
  levelTitle:document.getElementById('secretLevelTitle'),
  score:document.getElementById('secretScore'),
  problem:document.getElementById('secretProblem'),
  hints:document.getElementById('secretHints'),
  input:document.getElementById('secretInputDisplay'),
  bonus:document.getElementById('secretBonus'),
  allyBonus:document.getElementById('secretAllyBonus'),
  catBonus:document.getElementById('secretCatBonus'),
  passive:document.getElementById('secretPassive'),
  heroFill:document.getElementById('heroHpFill'),
  heroText:document.getElementById('heroHpText'),
  monFill:document.getElementById('monsterHpFill'),
  monText:document.getElementById('monsterHpText'),
  hero:document.getElementById('heroFighter'),
  monster:document.getElementById('monsterFighter'),
  keyboard:document.getElementById('secretKeyboard'),
  pauseBtn:document.getElementById('secretPauseBtn'),
  pausePanel:document.getElementById('secretPausePanel'),
  rTitle:document.getElementById('secretResultTitle'),
  rStars:document.getElementById('secretResultStars'),
  rStats:document.getElementById('secretResultStats'),
  rLines:document.getElementById('secretResultLines')
};
let secretState=null,secretTick=null;

function loadSecretSaves(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(SECRET_SAVE_KEY);
    if(!raw) raw=localStorage.getItem(SECRET_SAVE_KEY);
    const o=raw?JSON.parse(raw):null;
    return (o&&typeof o==='object'&&!Array.isArray(o))?o:{};
  }catch(e){return {};}
}
function saveSecretSaves(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(SECRET_SAVE_KEY,s); }catch(e){}
  try{ localStorage.setItem(SECRET_SAVE_KEY,s); }catch(e){}
}
function secretStarHTML(n){
  let s='';
  for(let i=0;i<3;i++) s+='<span class="'+(i<n?'on':'')+'">★</span>';
  return s;
}
function secretStarsFor(v,lines){
  if(v>=lines.maxScore) return 3;
  if(v>=lines.twoScore) return 2;
  if(v>=lines.minScore) return 1;
  return 0;
}
function secretMaxVisible(){
  // v1.2.0：显示到第 max(40, 已通关最高关+1) 关，无上限；可由40直接往上打
  const saves=loadSecretSaves();
  let max=SECRET_INIT_LEVEL;
  for(const key in saves){
    const rec=saves[key], k=Number(key);
    if(Number.isInteger(k)&&rec&&rec.stars>0&&k+1>max) max=k+1;
  }
  return max;
}
function renderSecretGrid(){
  const saves=loadSecretSaves();
  const maxVisible=secretMaxVisible();
  let html='';
  for(let k=1;k<=maxVisible;k++){
    const rec=saves[k]||{best:0,stars:0};
    html+='<div class="secret-cell '+(rec.stars>0?'cleared':'')+'" data-k="'+k+'">'+
      '<div class="lv">第'+k+'关</div><div class="st">'+secretStarHTML(rec.stars)+'</div>'+
      '<div class="bs">'+(rec.best>0?(Math.round(rec.best)+'分'):'未挑战')+'</div></div>';
  }
  sec.grid.innerHTML=html;
  sec.grid.querySelectorAll('.secret-cell').forEach(el=>{
    el.addEventListener('click',()=>secretStartLevel(Number(el.dataset.k)));
  });
}
function secretShow(which){
  if(which!=='battle') AudioSys.music('');        // v2.5.0：离开战斗停止背景音乐
  startScreen.style.display='none';gameScreen.style.display='none';resultScreen.style.display='none';
  sec.select.style.display='none';sec.battle.style.display='none';sec.result.style.display='none';
  // v8.2：秘境战斗过程中不显示持有的货币（金币/钥匙），其余页面正常显示
  const coinBadge=document.querySelector('.coin-badge');
  if(coinBadge) coinBadge.style.display=(which==='battle')?'none':'flex';
  const petEl=document.getElementById('petScreen'); if(petEl) petEl.style.display='none';
  const rankEl=document.getElementById('rankScreen'); if(rankEl) rankEl.style.display='none';
  if(which==='menu'){ startScreen.style.display='flex'; renderCoins(); }
  else if(which==='select'){ sec.select.style.display='flex'; renderSecretGrid(); }
  else if(which==='battle') sec.battle.style.display='flex';
  else if(which==='result') sec.result.style.display='flex';
  else if(which==='pet'){ petEl.style.display='flex'; renderPet(); renderCoins(); }
  else if(which==='rank'){ rankEl.style.display='flex'; renderRank(); renderCoins(); }
}
function secretInitKeyboard(){
  sec.keyboard.innerHTML='';
  ['1','2','3','4','5','6','7','8','9','删除','0','提交'].forEach(t=>{
    const b=document.createElement('button');
    b.className='key '+(t==='删除'?'key-del':(t==='提交'?'key-submit':''));
    b.textContent=t;
    b.addEventListener('click',()=>secretKey(t));
    sec.keyboard.appendChild(b);
  });
}
function secretKey(t){
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不接受输入
  if(t==='删除') s.input=s.input.slice(0,-1);
  else if(t==='提交'){ secretSubmit(); return; }
  else s.input+=t;
  sec.input.textContent=s.input||' ';
}
function secretStartLevel(k){
  const lines=secretStarLines(k);
  // v1.2.0：本局开始时锁定宠物等级与技能状态（心情已删除）
  const v7=loadV7();
  const lv=v7.petLevel;
  const reduction=moodBurnReduction(lv);
  secretState={
    level:k,active:true,locked:false,input:'',idx:0,paused:false,pauseArmed:false, // v2.2.7 暂停支持
    playerHP:1000,enemyHP:lines.enemyHP,enemyMax:lines.enemyHP,
    score:0,correct:0,wrong:0,qStart:0,q:null,
    noSpecial:{v:0},lines:lines,startedAt:Date.now(),
    levelSnapshot:lv,burnReduction:reduction,
    steadfastReady:hasSteadfast(lv),   // 不屈意志：20级解锁，本局可用一次
    shieldReady:hasHardShield(lv),     // 硬核护盾：30级解锁，本局首次挨刀免伤
    steadfastActive:false,steadfastTimer:null
  };
  clearSteadfastVisual();
  sec.levelTitle.textContent='第 '+k+' 关 · 炎魔';
  sec.bonus.innerHTML='🛡 +'+lines.bonus.hp+'%<br>🗡 +'+lines.bonus.dmg+'%';
  const rawDps=5*(1+lines.bonus.dmg/100);
  const effDps=Math.max(0,rawDps-reduction);
  // v2.5.1：中间栏极窄，加成改成图标化短文本，避免 360px 竖排；猫猫显示真实减免比例
  if(sec.allyBonus) sec.allyBonus.textContent='我方 +0%';
  if(sec.catBonus) sec.catBonus.textContent='🐈 '+(reduction>0?('-'+Math.round(reduction/rawDps*100)+'%'):'+0%');
  sec.passive.textContent='🔥 -'+effDps.toFixed(1)+'/秒';
  secretShow('battle');
  if(sec.pausePanel) sec.pausePanel.style.display='none'; // v2.2.7：重开时复位暂停面板
  if(sec.keyboard) sec.keyboard.style.display='';
  if(sec.problem) sec.problem.style.visibility='';
  if(sec.input) sec.input.style.visibility='';
  secretInitKeyboard();
  secretUpdateHP();
  secretNextProblem();
  if(secretTick) clearInterval(secretTick);
  secretTick=setInterval(()=>secretBurn(Guard.splitMult()),100);   // v1.1.0 分屏时灼烧×4
  AudioSys.music('secret');                       // v2.5.0：秘境背景音乐
}
// 不屈意志：进入 5 秒不死状态（血条保持 0，角色与猫发光闪烁）
function triggerSteadfast(){
  const s=secretState;
  if(!s||!s.steadfastReady||s.steadfastActive) return false;
  s.steadfastReady=false;
  s.steadfastActive=true;
  s.playerHP=0;
  if(sec.hero) sec.hero.classList.add('steadfast-glow');
  const bcat=document.getElementById('battleCat');
  if(bcat) bcat.classList.add('steadfast-glow');
  clearTimeout(s.steadfastTimer);
  s.steadfastTimer=setTimeout(()=>{
    // 5 秒到仍未回血 → 死亡
    if(s==secretState && s.steadfastActive && s.active){
      s.steadfastActive=false;
      clearSteadfastVisual();
      secretFinish(false);
    }
  },5000);
  return true;
}
function clearSteadfastVisual(){
  if(sec&&sec.hero) sec.hero.classList.remove('steadfast-glow');
  const bcat=document.getElementById('battleCat');
  if(bcat) bcat.classList.remove('steadfast-glow');
}
// 恢复 250 血（答对时），若处于不屈意志则解除保护继续游戏
function recoverFromSteadfast(){
  const s=secretState;
  if(!s||!s.steadfastActive) return;
  s.steadfastActive=false;
  clearTimeout(s.steadfastTimer);
  clearSteadfastVisual();
}
function secretBurn(mult){
  const s=secretState;
  if(!s||!s.active||s.paused) return; // v2.2.7：暂停期间停止灼烧
  mult=mult||1;                                       // 默认1，兼容历史直调
  if(s.steadfastActive){ secretUpdateHP(); return; }   // 不屈意志期间灼烧不致死，血维持0
  const rawDps=5*(1+s.lines.bonus.dmg/100);
  const dps=Math.max(0,rawDps-s.burnReduction);
  s.playerHP=Math.max(0,s.playerHP-dps*0.1*mult);
  secretUpdateHP();
  if(s.playerHP<=0){
    // 生命归零：先看不屈意志能否触发
    if(!triggerSteadfast()) secretFinish(false);
  }
}
// 算式强制单行：按中间区域实际宽度自动缩放字号，避免长算式折行
function secretFitProblem(){
  fitProblemLine(sec.problem,10);              // v2.1.0：统一走单行自适应，仍保留秘境两侧安全间距
}
function secretNextProblem(){
  const s=secretState;
  if(!s||!s.active) return;
  // v2.2.7：暂停已就绪时，在切下一题的瞬间才真正暂停，不提前透题
  if(s.pauseArmed && s.idx>0){ secretApplyPause(); return; }
  s.idx++;
  // v2.5.0：普通/困难不连续出同一道题
  let q=generateSecretProblem(s.level,s.idx,s.noSpecial);
  for(let t=0;t<24 && s.qPrevText===q.text;t++) q=generateSecretProblem(s.level,s.idx,s.noSpecial);
  s.qPrevText=q.text;
  s.q=q; s.qStart=performance.now(); s.input='';
  sec.input.textContent=' ';
  sec.problem.innerHTML=q.text.replace(/🔥/g,'<span class="fire">🔥</span>');
  secretFitProblem();
  sec.hints.textContent=(q.hints&&q.hints.length)
    ? '提示：'+q.hints.map((h,i)=>['①','②','③','④'][i]+secretDigitName(h.p)+'位是'+h.v).join('　')
    : '';
  s.locked=false;
}
function secretUpdateHP(){
  const s=secretState; if(!s) return;
  sec.heroFill.style.width=Math.max(0,s.playerHP/1000*100)+'%';
  sec.heroText.textContent=Math.ceil(s.playerHP)+' / 1000';
  sec.monFill.style.width=Math.max(0,s.enemyHP/s.enemyMax*100)+'%';
  sec.monText.textContent=Math.ceil(s.enemyHP)+' / '+s.enemyMax;
  sec.score.textContent=Math.round(s.score)+' 分';
}
// 抛体运动：x=x0+vx·t，y=y0+vy·t+½gt²（g 向下），在 T 秒命中目标
function secretThrow(fromId,toId,icon,dmg,color,onHit){
  // v2.2.6 调试钩子：自动答题时跳过 0.62 秒投弹动画，直接结算命中
  if(typeof debugFastMode!=='undefined' && debugFastMode && typeof onHit==='function'){ onHit(); return; }
  const a=document.getElementById(fromId).getBoundingClientRect();
  const b=document.getElementById(toId).getBoundingClientRect();
  const x0=a.left+a.width/2,y0=a.top+a.height/2;
  const x1=b.left+b.width/2,y1=b.top+b.height/2;
  const el=document.createElement('div');
  el.className='projectile';el.textContent=icon;
  el.style.left=x0+'px';el.style.top=y0+'px';
  document.body.appendChild(el);
  const T=0.62,G=1500;
  const vx=(x1-x0)/T, vy=(y1-y0-0.5*G*T*T)/T;
  const t0=performance.now();
  function frame(now){
    const t=(now-t0)/1000;
    if(t>=T){
      el.remove();
      const r=document.getElementById(toId).getBoundingClientRect();
      if(dmg!==null && dmg!==undefined){
        const f=document.createElement('div');
        f.className='dmg-float';f.textContent='-'+Math.round(dmg);f.style.color=color;
        f.style.left=(r.left+r.width/2)+'px';f.style.top=r.top+'px';
        document.body.appendChild(f);
        setTimeout(()=>f.remove(),1000);
      }
      const target=document.getElementById(toId);
      target.classList.remove('hit-flash');void target.offsetWidth;target.classList.add('hit-flash');
      if(onHit) onHit();
      return;
    }
    el.style.left=(x0+vx*t)+'px';
    el.style.top=(y0+vy*t+0.5*G*t*t)+'px';
    el.style.transform='translate(-50%,-50%) rotate('+(t/T*720)+'deg)';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function secretSubmit(){
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused||!s.input) return;
  s.locked=true;
  const elapsed=(performance.now()-s.qStart)/1000;
  let correct=false;
  try{ correct=(BigInt(s.input)===BigInt(s.q.answer)); }catch(e){}
  if(correct){
    s.score+=1000/(3+elapsed);              // 仅答对计分，答错 0 分
    s.correct++;
    // 不屈意志期间答对：恢复 250 血、解除保护、继续游戏
    if(s.steadfastActive){
      recoverFromSteadfast();
      s.playerHP=250;
    }else{
      s.playerHP=Math.min(1000,s.playerHP+250);   // 与投弹同时回血
    }
    secretUpdateHP();
    secretThrow('heroFighter','monsterFighter','💣',500,'#ffd54f',()=>{
      s.enemyHP=Math.max(0,s.enemyHP-500);
      secretUpdateHP();
      if(s.enemyHP<=0){ secretFinish(true); return; }
      secretNextProblem();
    });
  }else{
    s.wrong++;
    const dmg=200*(1+s.lines.bonus.dmg/100);
    secretThrow('monsterFighter','heroFighter','🔪',dmg,'#ff6b6b',()=>{
      // 硬核护盾：本局第一次挨刀免伤（优先于不屈意志判定）
      if(s.shieldReady){
        s.shieldReady=false;
        if(sec.hero){ sec.hero.classList.remove('shield-flash'); void sec.hero.offsetWidth; sec.hero.classList.add('shield-flash'); }
        secretNextProblem();
        return;
      }
      // 不屈意志期间挨刀 → 依旧死亡
      if(s.steadfastActive){
        s.steadfastActive=false;
        clearTimeout(s.steadfastTimer);
        clearSteadfastVisual();
        secretFinish(false);
        return;
      }
      s.playerHP=Math.max(0,s.playerHP-dmg);
      secretUpdateHP();
      if(s.playerHP<=0){
        // 挨刀归零也触发不屈意志；若无则直接失败
        // v8.5 修复：触发成功后必须解锁并出下一题（secretNextProblem 是唯一 s.locked=false 处），
        // 否则提交时置的 s.locked=true 永远不解除，玩家无法答题只能等 5 秒 timer 死亡
        if(triggerSteadfast()){
          secretNextProblem();
        }else{
          secretFinish(false);
        }
        return;
      }
      secretNextProblem();
    });
  }
  sec.score.textContent=Math.round(s.score)+' 分';
}
function secretFinish(win){
  const s=secretState;
  if(!s||!s.active) return;
  s.active=false;
  s.steadfastActive=false;
  clearTimeout(s.steadfastTimer);
  clearSteadfastVisual();
  clearInterval(secretTick);
  Guard.onGameEnd();                       // v1.1.0：清除防外挂活跃标记
  const final=Math.round(s.score);
  const stars=win?secretStarsFor(final,s.lines):0;
  let keyGot=0;
  if(win){
    const saves=loadSecretSaves();
    const cur=saves[s.level]||{best:0,stars:0};
    saves[s.level]={best:Math.max(cur.best,final),stars:Math.max(cur.stars,stars)};
    saveSecretSaves(saves);
    keyGot=claimSecretKey(s.level);          // v8.0：40关起每关首次通关发1钥匙
  }
  window._lastKeyGot=keyGot;
  sec.rTitle.textContent=win?'讨伐成功':'讨伐失败';
  sec.rTitle.className='sr-title'+(win?'':' lose');
  sec.rStars.innerHTML=secretStarHTML(stars);
  const used=((Date.now()-s.startedAt)/1000).toFixed(1);
  sec.rStats.innerHTML='本次得分：<b>'+final+'</b><br>答对 '+s.correct+' 题 · 答错 '+s.wrong+' 题 · 用时 '+used+' 秒'
    +(keyGot?'<br><span style="color:#ffe680;">🗝️ 首次通关奖励：钥匙 +1</span>':'');
  sec.rLines.innerHTML='⭐ '+s.lines.minScore.toFixed(0)+' 分　⭐⭐ '+s.lines.twoScore.toFixed(0)+' 分　⭐⭐⭐ '+s.lines.maxScore.toFixed(0)+' 分<br>妖怪血量 '+s.enemyMax+' · 需 '+s.lines.need+' 个炸弹'+(win?'':'（未通关不计成绩）');
  secretShow('result');
}
/* v2.2.7：秘境暂停 / 继续 / 暂停中退出 */
function secretApplyPause(force){
  const s=secretState;
  if(!s||!s.active||s.paused) return;
  s.pauseImmediate=!!force; s.pauseLifeBefore=s.playerHP;
  s.paused=true;s.pauseArmed=false;
  if(sec.pauseBtn) sec.pauseBtn.classList.remove('armed');
  clearInterval(secretTick); secretTick=null;
  if(sec.keyboard) sec.keyboard.style.display='none';
  if(sec.problem) sec.problem.style.visibility='hidden';
  if(sec.input) sec.input.style.visibility='hidden';
  if(sec.pausePanel) sec.pausePanel.style.display='flex';
  if(typeof Guard!=='undefined') Guard.onGameEnd();
}
function secretResume(){
  const s=secretState;
  if(!s||!s.active||!s.paused) return;
  s.paused=false;
  if(sec.pausePanel) sec.pausePanel.style.display='none';
  if(sec.keyboard) sec.keyboard.style.display='';
  if(sec.problem) sec.problem.style.visibility='';
  if(sec.input) sec.input.style.visibility='';
  // v2.5.0：立即暂停——同关同题，回来扣 25% 血（保底 1%，不足 1% 不扣）
  if(s.pauseImmediate && settings.pauseNow){
    if(s.pauseLifeBefore>=10) s.playerHP=Math.max(10,s.pauseLifeBefore-250);
    secretUpdateHP();
    if(s.playerHP<=0){ secretFinish(false); s.pauseImmediate=false; return; }
  }else{
    secretNextProblem();
  }
  s.pauseImmediate=false;
  if(secretTick) clearInterval(secretTick);
  secretTick=setInterval(()=>secretBurn(Guard.splitMult()),100);
}
function secretExit(){
  const s=secretState;
  if(s){ s.active=false;s.paused=false;s.pauseArmed=false;clearTimeout(s.steadfastTimer); }
  clearInterval(secretTick); secretTick=null;
  clearSteadfastVisual();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  secretShow('select');
}
if(sec.pauseBtn) sec.pauseBtn.addEventListener('click',()=>{
  const s=secretState;
  if(!s||!s.active||s.paused) return;
  if(settings.pauseNow){ secretApplyPause(true); return; }
  s.pauseArmed=!s.pauseArmed;
  sec.pauseBtn.classList.toggle('armed',s.pauseArmed);
  if(s.pauseArmed) showOpTip(sec.pauseBtn,PAUSE_NOTE);
});
const secretResumeBtn=document.getElementById('secretResumeBtn');
if(secretResumeBtn) secretResumeBtn.addEventListener('click',secretResume);
const secretPauseQuitBtn=document.getElementById('secretPauseQuitBtn');
if(secretPauseQuitBtn) secretPauseQuitBtn.addEventListener('click',secretExit);
document.getElementById('modeSecret').addEventListener('click',()=>secretShow('select'));
document.getElementById('secretBackMenu').addEventListener('click',()=>secretShow('menu'));
document.getElementById('secretBackList').addEventListener('click',(e)=>{
  showOpTip(e.currentTarget,PAUSE_NOTE);  // v2.2.7：退出键冒出提示气泡
  if(secretState){ secretState.active=false; secretState.paused=false; secretState.pauseArmed=false; clearTimeout(secretState.steadfastTimer); }
  clearInterval(secretTick);
  clearSteadfastVisual();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  secretShow('select');
});
document.getElementById('secretRetryBtn').addEventListener('click',()=>secretStartLevel(secretState.level));
document.getElementById('secretResultBack').addEventListener('click',()=>secretShow('select'));
document.addEventListener('keydown',(e)=>{
  const s=secretState;
  if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不响应键盘
  const k=e.key;
  if(k>='0'&&k<='9') secretKey(k);
  else if(k==='Backspace'||k==='Delete'){ e.preventDefault(); secretKey('删除'); }
  else if(k==='Enter') secretKey('提交');
});

/* ================= v1.2.0 我的宠物（心情/投喂已删除，只留等级） ================= */
const petEl={
  screen:document.getElementById('petScreen'),
  cat:document.getElementById('petCat'),
  levelInfo:document.getElementById('petLevelInfo'),
  skills:document.getElementById('petSkills'),
  upgrade:document.getElementById('upgradeBtn'),
  msg:document.getElementById('petMsg')
};
function petMsg(text){
  if(!petEl.msg) return;
  petEl.msg.textContent=text;
  clearTimeout(petMsg._t);
  petMsg._t=setTimeout(()=>{ if(petEl.msg) petEl.msg.textContent=''; },2400);
}
function petReductionText(level){
  const r=moodBurnReduction(level);
  return r>0?('每秒灼烧减免 -'+r.toFixed(1)):null;
}
function renderPet(){
  if(!petEl.screen) return;
  const v7=loadV7();
  const lv=v7.petLevel;
  const cfg=petCfgFor(lv);
  if(petEl.levelInfo){
    const lvColor=lv>=30?'#ffe680':(lv>=20?'#7fe9ff':'');
    const parts=['<span'+(lvColor?' style="color:'+lvColor+'"':'')+'>等级 '+lv+'</span>'];
    const red=petReductionText(lv); if(red) parts.push(red);
    parts.push('钥匙 🗝️ '+v7.keys);
    petEl.levelInfo.innerHTML=parts.join(' · ');
  }
  if(petEl.skills){
    const s=[];
    s.push(hasSteadfast(lv)?'<span class="pet-skill-on">✨ 不屈意志已解锁（生命归零时 5 秒不死）</span>':'🔒 不屈意志（20 级解锁）');
    s.push(hasHardShield(lv)?'<span class="pet-skill-on">🛡 硬核护盾已解锁（每局首次挨刀免伤）</span>':'🔒 硬核护盾（30 级解锁）');
    if(lv<12) s.push('🔒 灼烧减免（12 级解锁，每 2 级 -0.3，上限 -3.0/秒）');
    petEl.skills.innerHTML=s.join('<br>');
  }
  if(petEl.upgrade){
    const cost='（'+cfg.price+' 🐈'+(cfg.keyPrice>0?' + '+cfg.keyPrice+' 🗝️':'')+'）';
    petEl.upgrade.textContent='升级宠物'+cost;
    petEl.upgrade.disabled=v7.coins<cfg.price || v7.keys<cfg.keyPrice;
  }
  renderSeasonPanel();
  renderCoins();
}
function seasonIconHTML(id){
  if(id==='spring') return '<svg class="season-skill-icon"><use href="#iconSpring"/></svg>';
  if(id==='autumn') return '<svg class="season-skill-icon"><use href="#iconAutumn"/></svg>';
  if(id==='winter') return '<svg class="season-skill-icon"><use href="#iconWinter"/></svg>';
  return '<span class="season-icon-text">🐈</span>';
}
function renderSeasonPanel(){
  const head=document.getElementById('seasonHead'); if(!head) return;
  const si=seasonInfo();
  const tabs=document.getElementById('seasonTabs');
  if(tabs) tabs.innerHTML=SEASONS.map(s=>'<span class="season-tab'+(s.id===si.id?' active':'')+'">'+seasonIconHTML(s.id)+' '+s.name+'</span>').join('');
  head.innerHTML=seasonIconHTML(si.id)+' '+si.name+' · '+si.skill;
  const desc=document.getElementById('seasonDesc');
  if(desc) desc.textContent=si.unlocked?'本赛季仅限终极挑战生效，同时间只有一个主动技能。':'宠物达到 15 级后解锁本赛季主动技能（仅在终极挑战生效）。';
  const lvEl=document.getElementById('seasonLevel');
  if(lvEl) lvEl.innerHTML=si.unlocked?('技能等级 Lv.'+si.level+'（赛季结束重置为 1）'):'🔒 宠物 15 级解锁';
  const eff=document.getElementById('seasonEffect');
  if(eff) eff.textContent=si.unlocked?seasonEffectText(si.id,si.level):'';
  const cost=seasonCost(si.level), v7=loadV7();
  const costEl=document.getElementById('seasonCost');
  if(costEl) costEl.textContent=si.unlocked?('下一级消耗：'+cost.gold+' 🐈'+(cost.crystal>0?' + '+cost.crystal+' 💎':''))
    :('当前持有：'+v7.coins+' 🐈 · '+v7.crystals+' 💎');
  const btn=document.getElementById('seasonUpgradeBtn');
  if(btn){
    btn.disabled=!si.unlocked||v7.coins<cost.gold||v7.crystals<cost.crystal;
    btn.textContent=si.unlocked?('升级赛季技能（Lv.'+si.level+' → '+(si.level+1)+'）'):'宠物 15 级解锁';
  }
}
function petUpgrade(){
  const v7=loadV7();
  const cfg=petCfgFor(v7.petLevel);
  if(v7.coins<cfg.price){ petMsg('金币不够升级～'); return; }
  if(v7.keys<cfg.keyPrice){ petMsg('钥匙不够升级～'); return; }
  v7.coins-=cfg.price;
  v7.keys-=cfg.keyPrice;
  v7.petLevel+=1;
  saveV7(v7);
  renderPet();
  petMsg('升级成功！现在是 '+v7.petLevel+' 级猫咪！');
}
if(petEl.upgrade) petEl.upgrade.addEventListener('click',petUpgrade);
const seasonUpgradeBtn=document.getElementById('seasonUpgradeBtn');
if(seasonUpgradeBtn) seasonUpgradeBtn.addEventListener('click',seasonUpgrade);
document.getElementById('modePet').addEventListener('click',()=>secretShow('pet'));
document.getElementById('petBackMenu').addEventListener('click',()=>secretShow('menu'));
document.getElementById('rankEntryBtn').addEventListener('click',()=>secretShow('rank'));
document.getElementById('rankBackBtn').addEventListener('click',()=>secretShow('pet'));

/* ================= v1.2.0 全球排行榜（按宠物等级，娱乐向） ================= */
// 总人数 n：由关卡人数分布反推（过40关及以上的 634083 人 = 前 0.6%）
const RANK_N=105680504;
// 固定前20名（原始分数保留作分布锚点）：25680→25570，换算成新等级约 320→310
const RANK_TOP20=[
  ['3972',25680],['3123',25670],['1904',25660],['8652',25650],['4478',25650],
  ['3265',25630],['9013',25630],['6739',25630],['2580',25610],['7146',25610],
  ['3892',25610],['5407',25610],['8264',25590],['1938',25590],['4675',25590],
  ['9502',25590],['6281',25590],['3059',25570],['7814',25570],['2496',25570]
];
// 旧等级心情上限（历史分布锚点，仅用于把旧分数换成旧等级再继承）
function rankLevelCap(L){
  if(L<=9) return [0,125,150,175,200,250,500,1000,3000,8000][L];
  if(L<=14) return 18000+L*200;
  if(L<=19) return 18300+L*180;
  if(L<=24) return 18700+L*160;
  if(L<=29) return 19200+L*140;
  if(L<=34) return 19800+L*120;
  if(L<=39) return 20500+L*100;
  if(L<=44) return 21300+L*80;
  if(L<=49) return 22200+L*60;
  if(L<=54) return 23200+L*40;
  if(L<=59) return 23750+L*30;
  if(L<=64) return 24350+L*20;
  if(L<=69) return 25000+L*10;
  return 25700;
}
function moodToOldLevel(m){
  let L=1;
  for(let i=1;i<=70;i++){ if(rankLevelCap(i)<=m) L=i; else break; }
  return L;
}
// 旧分数 → 新等级（继承映射）
function moodToRankLevel(m){ return inheritLevel(moodToOldLevel(m)); }
// 新等级 → 旧等级（反推，用于名次分布）
function rankLevelToOld(L){
  for(let old=1;old<=10;old++) if(PET_INHERIT[old-1]===L) return old;
  if(L>30) return Math.max(10,Math.round((L-30)/5)+10);
  return 10;
}
function rankCnt(k){
  if(k>=95&&k<=97) return 1;
  if(k>=81&&k<=94) return 96-k;
  if(k>=71&&k<=80) return 18*Math.pow(1.2,80-k);
  if(k>=51&&k<=70) return rankCnt(71)*Math.pow(1.25,71-k);
  if(k>=41&&k<=50) return rankCnt(51)*Math.pow(1.35,51-k);
  return 0;
}
function rankPassed(k){
  let s=0; for(let j=k+1;j<=97;j++) s+=rankCnt(j);
  return Math.round(s)+1;
}
// 名次（越小越强）：按宠物等级反推旧等级再走关卡分布
function rankOfLevel(level,n){
  n=n||RANK_N;
  const L=Math.max(1,Math.floor(Number(level)||1));
  const oldLv=rankLevelToOld(L);
  if(oldLv<=11) return Math.round(n*0.006);
  let r=rankPassed(oldLv+29);
  // v2.2.6：同一旧等级覆盖 5 个新等级，round 会把 284/285 都判成旧61 → 同为第18名。
  // 按新等级在该组内做线性细分：组内越高名次越前，低于整组时顺延到下一档。
  if(L>30){
    const lo=Math.max(30,(oldLv-10)*5+30-2), hi=lo+5;
    const next=rankPassed(oldLv+28);   // 低一档旧等级的名次（数值更大）
    const f=Math.max(0,Math.min(1,(hi-1-L)/5));
    r=r+(next-r)*f;
  }
  return Math.max(1,Math.round(r));
}
function pctOfLevel(level,n){
  n=n||RANK_N;
  const pct=(1-rankOfLevel(level,n)/n)*100;
  return Math.min(99.99,Math.round(pct*100)/100);
}
function fmtRank(r){ return Math.max(1,Math.round(r)).toLocaleString('zh-CN'); }
function renderRank(){
  const box=document.getElementById('rankList');
  if(!box) return;
  const myLevel=loadV7().petLevel;
  const top=RANK_TOP20.map(([uid,m])=>({uid:uid,level:moodToRankLevel(m)}));
  const threshold=top[19].level;   // 前20门槛（约310级）
  const rows=[];
  let myRank,inserted=false;
  if(myLevel>=threshold){
    let ahead=0;
    for(const r of top){ if(r.level>myLevel) ahead++; }
    myRank=ahead+1;
    for(let i=0;i<ahead;i++) rows.push({idx:i+1,uid:top[i].uid,level:top[i].level,me:false});
    rows.push({idx:myRank,uid:'您',level:myLevel,me:true,pct:pctOfLevel(myLevel)});
    for(let i=ahead;i<top.length;i++) rows.push({idx:i+2,uid:top[i].uid,level:top[i].level,me:false});
    inserted=true;
  }else{
    for(let i=0;i<top.length;i++) rows.push({idx:i+1,uid:top[i].uid,level:top[i].level,me:false});
    myRank=Math.round(rankOfLevel(myLevel));
  }
  let html='';
  for(const r of rows){
    if(r.me){
      html+='<div class="rank-row me"><span class="rk-idx">'+fmtRank(r.idx)+'.</span>'
        +'<span class="rk-pct">(超过'+r.pct.toFixed(2)+'%)</span>'
        +'<span class="rk-uid">您</span><span class="rk-mood">Lv.'+r.level+'</span></div>';
    }else{
      html+='<div class="rank-row"><span class="rk-idx">'+r.idx+'.</span>'
        +'<span class="rk-uid">用户'+r.uid+'****</span><span class="rk-mood">Lv.'+r.level+'</span></div>';
    }
  }
  if(!inserted){
    html+='<div class="rank-row me"><span class="rk-idx">'+fmtRank(myRank)+'.</span>'
      +'<span class="rk-pct">(超过'+pctOfLevel(myLevel).toFixed(2)+'%)</span>'
      +'<span class="rk-uid">您</span><span class="rk-mood">Lv.'+myLevel+'</span></div>';
  }
  box.innerHTML=html;
}

/* ==================================================================
   v1.1.0 终极挑战（Ultimate）：无回血 · 敌方加成堆命 · 蓝条🧊破🔥
   ================================================================== */
const ULT_KEY='mathbrain_ultimate_v1';       // 存档：{stage,maxStage,lastPlayDay,save:{...}}
const ULT_MAX_LIFE=150000;                    // 血量上限（v1.1.3：10万→15万）
const ULT_BLUE_UNLOCK=71;                     // v1.1.3：蓝条从第71关开始累积（前70关直面火焰）
// v1.2.0：取消CD与金币，改为每天1次机会，北京时间凌晨3:00刷新
const ULT_DAILY=1;
function ultDayKey(now){ return last3am(now); }   // 当天3点时间戳=当天唯一key
const ultStageEl=document.getElementById('ultStage');
const ultHpFill=document.getElementById('ultHpFill');
const ultHpPct=document.getElementById('ultHpPct');
const ultBlueFill=document.getElementById('ultBlueFill');
const ultBluePct=document.getElementById('ultBluePct');
const ultProblemEl=document.getElementById('ultProblem');
const ultInputEl=document.getElementById('ultInput');
const ultBonusEl=document.getElementById('ultBonus');
const ultIceBtn=document.getElementById('ultIceBtn');
const ultIceCount=document.getElementById('ultIceCount');
const ultKeyboard=document.getElementById('ultKeyboard');
const ultScreen=document.getElementById('ultScreen');
const ultPausePanel=document.getElementById('ultPausePanel');
const ultSaveBtn=document.getElementById('ultSaveBtn');
const ultPauseBtn=document.getElementById('ultPauseBtn');
const ultBestLabel=document.getElementById('ultBestLabel');
const ultSeasonHome=document.getElementById('ultSeasonHome');
const ultAllyBonus=document.getElementById('ultAllyBonus');
const ultCatReduction=document.getElementById('ultCatReduction');
const ultYellowWrap=document.getElementById('ultYellowWrap');
const ultYellowFill=document.getElementById('ultYellowFill');
const ultYellowPct=document.getElementById('ultYellowPct');
const ultYellowBtn=document.getElementById('ultYellowBtn');
const ultYellowCount=document.getElementById('ultYellowCount');
const ultWinterFlash=document.getElementById('ultWinterFlash');

// v1.1.2：页面内提示/弹窗，替代 WebView 中失效的 alert/confirm
function ultToast(msg){
  let t=document.getElementById('ultToast');
  if(!t){ t=document.createElement('div'); t.id='ultToast'; t.className='ult-toast'; document.body.appendChild(t); }
  t.textContent=msg; t.style.display='block';
  clearTimeout(ultToast._t);
  ultToast._t=setTimeout(()=>{ t.style.display='none'; },2800);
}
function ultShowModal(title,msg,btns){
  const m=document.getElementById('ultModal');
  document.getElementById('ultModalTitle').textContent=title;
  document.getElementById('ultModalMsg').textContent=msg;
  const box=document.getElementById('ultModalBtns'); box.innerHTML='';
  btns.forEach(b=>{
    const el=document.createElement('button');
    el.className='ult-modal-btn'+(b.primary?' primary':'');
    el.textContent=b.label;
    el.addEventListener('click',()=>{ m.style.display='none'; b.fn(); });
    box.appendChild(el);
  });
  m.style.display='flex';
}

function ultLoad(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(ULT_KEY);
    if(!raw) raw=localStorage.getItem(ULT_KEY);
    const o=raw?JSON.parse(raw):null;
    if(o&&typeof o==='object'&&!Array.isArray(o)) return {stage:o.stage||0,maxStage:o.maxStage||0,lastPlayDay:o.lastPlayDay||0,save:o.save||null};
  }catch(e){}
  return {stage:0,maxStage:0,lastPlayDay:0,save:null};
}
function ultSave(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(ULT_KEY,s); }catch(e){}
  try{ localStorage.setItem(ULT_KEY,s); }catch(e){}
}
// v1.1.2：统一写入完整进度（答对/答错/保存退出共用），防止杀后台丢档
// v1.1.5：exitMode 标记离场方式——'active'(进行中) / 'paused'(暂停) / 'saved'(显式保存退出)
function ultWriteSave(s,exitMode){
  if(!s||!s.q) return;
  const meta=ultLoad();
  if(s.stage>meta.stage) meta.stage=s.stage;
  meta.save={stage:s.stage,hp:s.hp,ice:s.ice,blue:s.blue,q:{a:s.q.a,b:s.q.b,op:s.q.op,ans:String(s.q.ans),special:s.q.special,hideIdx:s.q.hideIdx,hidePos:s.q.hidePos,wholeHide:s.q.wholeHide,revealed:s.q.revealed},
    skill:s.skill,skillLevel:s.skillLevel,seasonKey:s.seasonKey,maxLife:s.maxLife,iceUsed:s.iceUsed,
    yellow:s.yellow,yellowCharges:s.yellowCharges,lockedQuestion:s.lockedQuestion,exitMode:exitMode||'active'};
  ultSave(meta);
}
// v1.1.5：启动时检查——未暂停、未显式保存就离开（=直接杀后台）视为放弃本次挑战：删档 + 消耗当日机会
let ultLastAbandonGain=null;
function ultCheckAbandon(){
  const meta=ultLoad();
  if(!meta.save||meta.save.exitMode!=='active') return false;
  const reached=meta.save.stage||0;
  if(reached>meta.maxStage) meta.maxStage=reached;
  ultLastAbandonGain=ultGrantRewards(reached,true);   // v2.0.0：弃权结算（<150关无水晶）
  meta.stage=0;
  meta.save=null;
  meta.lastPlayDay=ultDayKey();   // v1.2.0：弃权消耗当日机会；v2.0.0 仍消耗当日机会
  ultSave(meta);
  return true;
}
// v1.2.0：今日是否还有挑战机会（当日3点后算新的一天）
function ultCanPlay(now){
  if(typeof dbgUltUnlimited!=='undefined' && dbgUltUnlimited) return true;   // v2.2.6 调试：无限次数
  const meta=ultLoad();
  if(meta.save) return true;                    // 有存档=同一局续玩，不占新机会
  return meta.lastPlayDay!==ultDayKey(now);
}
function ultNextResetText(now){
  const d=new Date(now||Date.now()); d.setHours(3,0,0,0); if(d.getTime()<=(now||Date.now())) d.setDate(d.getDate()+1);
  const ms=d.getTime()-(now||Date.now());
  const h=Math.floor(ms/3600000),m=Math.floor((ms%3600000)/60000);
  return '距下次刷新还有 '+h+' 小时 '+m+' 分钟';
}
function ultRenderBest(){
  if(ultBestLabel) ultBestLabel.textContent='最高达到：第 '+ultLoad().maxStage+' 关';
  if(ultSeasonHome){
    const si=seasonInfo();
    ultSeasonHome.textContent=si.name+' · '+si.skill+(si.unlocked?' Lv.'+si.level:'（15级解锁）');
  }
}

/* ---------- 关卡数值公式（纯逻辑，便于验证） ---------- */
function ultAddLimit(k){                       // 加数/减数上限
  if(k<=100) return k;
  return 100*Math.pow(k-100,0.7);
}
function ultAddSubProb(k){                     // 101-149 出现加减法的概率(%)
  return 300-2*k;
}
function ultFactorCap(k){                      // 因数上限
  if(k<=149) return k-90;
  if(k<=499) return 0.033*Math.pow(k,1.5);
  if(k<=999) return 0.0015*k*k;
  if(k<=1999) return 0.0000015*k*k*k;
  return 3.75e-13*Math.pow(k,5);
}
function ultEnemyBonus(k){                     // 敌方加成百分比(%)
  if(k<=100) return k;
  if(k<=300) return 100*Math.pow(1.14,0.1*(k-100));
  return 141*Math.pow(k,0.4);
}
function ultIsSpecial(k){                      // 特殊关：100-299 的3倍数；300+ 的2倍数
  if(k>=100&&k<=299) return k%3===0;
  if(k>=300) return k%2===0;
  return false;
}
function ultBlueGain(t){                       // 蓝条积累百分比：t=本题用时(秒)
  if(t<5) return (8-t)*6.25;
  return 93.75/t;
}
/* v2.0.0 技能作用于终极挑战：凛冽寒风减敌方加成，悉心保养减每秒掉血，黄牌锁血 */
function ultEffectiveBonus(s){
  const base=ultEnemyBonus(s.stage);
  if(s.skill==='winter') return base-winterIceReduce(s.skillLevel)*s.iceUsed;
  return base;
}
function ultCurrentDps(s){
  if(!s||s.lockedQuestion) return 0;
  const raw=5*(1+ultEffectiveBonus(s)/100);
  const reduce=(s.skill==='summer')?summerReduce(s.skillLevel):0;
  return Math.max(0,raw-reduce);
}
function ultMaxLife(s){ return s&&s.maxLife? s.maxLife:ULT_MAX_LIFE; }

/* ---------- 状态与出题 ---------- */
let ultState=null, ultTick=null;
function ultNewProblem(k){
  let op='+',a,b,ans;
  let type='add';
  if(k<=100) type='add';
  else if(k<=149) type=(Math.random()*100<ultAddSubProb(k))?'add':'mul';
  else type='mul';
  if(type==='add'){
    const L=ultAddLimit(k), lo=Math.max(1,Math.floor(L*0.3));
    const big=getRandomInt(Math.min(lo,Math.floor(L)),Math.max(lo,Math.floor(L)));
    const small=getRandomInt(lo,big);
    op=Math.random()<0.5?'+':'−';
    if(op==='+'){ a=big;b=small;ans=big+small; }
    else{ a=big;b=small;ans=big-small; }         // big>=small 保证非负
  }else{
    const cap=Math.max(2,Math.floor(ultFactorCap(k)));
    const lo=Math.max(1,Math.floor(cap*0.3));
    a=getRandomInt(lo,cap); b=getRandomInt(lo,cap);
    op='×'; ans=a*b;
  }
  const special=ultIsSpecial(k);
  let hideIdx=-1,hidePos=0;
  if(special){
    // v1.1.1：与秘境一致，🔥 只波及一位数字。优先选位数≥2 的操作数
    const sa=String(a).length, sb=String(b).length;
    hideIdx=(sa>=2&&sb>=2)?(Math.random()<0.5?0:1):(sa>=2?0:1);
    const len=String(hideIdx===0?a:b).length;
    hidePos=len>1?getRandomInt(0,len-1):0;
  }
  return {a:a,b:b,op:op,ans:ans,special:special,hideIdx:hideIdx,hidePos:hidePos,revealed:false,qStart:Date.now()};
}
/* v2.5.0：终极挑战不连续出同一道题 */
function ultQuestionKey(q){ return q?(q.a+'|'+q.op+'|'+q.b):''; }
function ultNewProblemDedup(stage){
  let q=ultNewProblem(stage), prev=ultQuestionKey(ultState&&ultState.q);
  for(let i=0;i<24 && ultQuestionKey(q)===prev;i++) q=ultNewProblem(stage);
  return q;
}
// v1.1.1：数字位替换（pos=0 个位），用字符串操作避免大数精度问题
function ultDigitAt(n,pos){
  const s=String(n),p=s.length-1-pos;
  return (p>=0&&p<s.length)?Number(s[p]):0;
}
function ultFireNumber(n,pos){
  const s=String(n),p=s.length-1-pos;
  return (p<0||p>=s.length)?s:s.slice(0,p)+'🔥'+s.slice(p+1);
}
function ultFireHTML(n,pos){
  return ultFireNumber(n,pos).replace(/🔥/g,'<span class="fire">🔥</span>');
}
function ultProblemHTML(q){
  const whole=q.wholeHide;   // v1.1.0 旧存档：整个操作数被遮，保持原样
  const a=(q.special&&!q.revealed&&q.hideIdx===0)?(whole?'<span class="fire">🔥</span>':ultFireHTML(q.a,q.hidePos)):String(q.a);
  const b=(q.special&&!q.revealed&&q.hideIdx===1)?(whole?'<span class="fire">🔥</span>':ultFireHTML(q.b,q.hidePos)):String(q.b);
  return a+' '+q.op+' '+b;
}
function ultInputStr(q){ return q.special?String(ultDigitAt(q.hideIdx===0?q.a:q.b,q.hidePos)):''; }

/* ---------- 启动 / 恢复 ---------- */
function ultStart(resume){
  const meta=ultLoad();
  const saved=(resume&&meta.save)?meta.save:null;
  // v1.2.0：每天1次机会（凌晨3点刷新）；续玩同一局不占新机会
  if(!saved){
    if(!ultCanPlay()){ ultToast('今日挑战机会已用完，'+ultNextResetText()); return; }
    meta.lastPlayDay=ultDayKey();
    ultSave(meta);
  }
  // v2.0.0：赛季技能按开局时锁定，仅宠物≥15级生效
  const si=seasonInfo();
  const skill=si.unlocked?si.id:null;
  const skillLevel=si.unlocked?si.level:0;
  const seasonKey=si.key;
  const maxLife=ULT_MAX_LIFE*(skill==='spring'?(1+springHpPct(skillLevel)/100):1);
  ultState={
    stage:saved?saved.stage:1,
    hp:saved?saved.hp:maxLife,
    ice:saved?saved.ice:0,
    blue:saved?saved.blue:0,
    skill:saved?(saved.skill||skill):skill,
    skillLevel:saved?(saved.skillLevel||skillLevel):skillLevel,
    seasonKey:saved?(saved.seasonKey||seasonKey):seasonKey,
    maxLife:saved?(saved.maxLife||maxLife):maxLife,
    iceUsed:saved?(saved.iceUsed||0):0,
    yellow:saved?(saved.yellow||0):0,
    yellowCharges:saved?(saved.yellowCharges||0):0,
    lockedQuestion:saved?!!saved.lockedQuestion:false,
    input:'', active:true, locked:false,
    saveArmed:false, pauseArmed:false, paused:false
  };
  stopAllScreens();
  ultScreen.style.display='flex';
  // v1.1.3 修复题目空白：两段式保存退出/暂停会隐藏题目与控件，恢复时必须复位
  ultProblemEl.style.visibility='';
  if(ultKeyboard) ultKeyboard.style.display='';
  if(ultIceBtn) ultIceBtn.style.display='';
  if(ultSaveBtn) ultSaveBtn.style.display='none';   // v2.5.0：保存退出并入 ⏸️
  if(ultPauseBtn) ultPauseBtn.style.display='';
  if(ultYellowBtn) ultYellowBtn.style.display=(ultState.skill==='autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=(ultState.skill==='autumn')?'flex':'none';
  if(ultWinterFlash) ultWinterFlash.classList.remove('flash');
  if(ultPausePanel) ultPausePanel.style.display='none';
  const coinBadge=document.querySelector('.coin-badge'); if(coinBadge) coinBadge.style.display='none';
  ultInitKeyboard();
  if(saved&&saved.q){
    ultState.q=saved.q; ultState.q.qStart=Date.now();
    if(ultState.q.special&&ultState.q.hidePos===undefined){ ultState.q.wholeHide=true; ultState.q.hidePos=0; }
  }else{
    ultState.q=ultNewProblemDedup(ultState.stage);
  }
  ultWriteSave(ultState,'active');   // v1.1.5：进入战斗即为进行中，续玩后再次杀后台同样按弃权处理
  ultRender();
  if(ultTick) clearInterval(ultTick);
  ultTick=setInterval(ultUltTick,100);
  AudioSys.music('ult');                          // v2.5.0：终极挑战背景音乐
  startTime=Date.now();
}
function stopAllScreens(){
  startScreen.style.display='none';
  gameScreen.style.display='none';
  resultScreen.style.display='none';
  sec.select.style.display='none';sec.battle.style.display='none';sec.result.style.display='none';
  const petEl=document.getElementById('petScreen'); if(petEl) petEl.style.display='none';
  const rankEl=document.getElementById('rankScreen'); if(rankEl) rankEl.style.display='none';
  ultScreen.style.display='none';
  const ur=document.getElementById('ultResultScreen'); if(ur) ur.style.display='none';
}
function ultInitKeyboard(){
  ultKeyboard.innerHTML='';
  ['1','2','3','4','5','6','7','8','9','删除','0','提交'].forEach(t=>{
    const b=document.createElement('button');
    b.className='key '+(t==='删除'?'key-del':(t==='提交'?'key-submit':''));
    b.textContent=t;
    b.addEventListener('click',()=>ultKey(t));
    ultKeyboard.appendChild(b);
  });
}
function ultKey(t){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  // v1.1.4：提交键不受 hint 清除影响；hint 提示仅在实际输入数字/删除时清除
  if(t==='提交'){ ultSubmit(); return; }
  if(ultInputEl.classList.contains('hint')){ ultInputEl.classList.remove('hint'); s.input=''; }
  if(t==='删除') s.input=s.input.slice(0,-1);
  else s.input+=t;
  ultRender();
}
function ultUseIce(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  if(!s.q.special||s.q.revealed||s.ice<=0) return;
  s.ice--; s.q.revealed=true;
  if(s.skill==='winter'){
    s.iceUsed++;
    if(ultWinterFlash){ ultWinterFlash.classList.remove('flash'); void ultWinterFlash.offsetWidth; ultWinterFlash.classList.add('flash'); }
  }
  ultRender();
}
function ultUseYellow(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused) return;
  if(s.skill!=='autumn'||s.yellowCharges<=0) return;
  s.yellowCharges--;
  s.lockedQuestion=true;
  ultToast('🟨 黄牌警告：本题锁血，可无限试错！');
  ultRender();
}
function ultUltTick(){
  const s=ultState;
  if(!s||!s.active||s.paused) return;
  const dps=ultCurrentDps(s);
  s.hp=Math.max(0,s.hp-dps*0.1*(typeof Guard!=='undefined'?Guard.splitMult():1));
  if(s.hp<=0){ ultFinish(); return; }
  ultRender();
}
/* v2.5.0：终极挑战每过 10 关，螃蟹说一句不服气的话（无攻击性敏感词） */
const ULT_CRAB_LINES=[
  '哼，刚才那题算你走运！',
  '可恶，居然还能答对？',
  '别得意，我可是巨型螃蟹！',
  '无能狂怒……才、才没有！',
  '我、我只是让着你而已！',
  '好胜心满满的你，真讨厌！',
  '再来十关，我一定会赢！',
  '气到冒烟，怎么又答对了！'
];
let ultCrabTalkTimer=null;
function ultCrabTalk(){
  const b=document.getElementById('crabBubble'); if(!b) return;
  const n=(ultState&&ultState.stage)||1;
  const idx=Math.max(0,Math.floor(n/10)-1)%ULT_CRAB_LINES.length;
  b.textContent=ULT_CRAB_LINES[idx];
  b.classList.add('show');
  AudioSys.voice('crab');
  clearTimeout(ultCrabTalkTimer);
  ultCrabTalkTimer=setTimeout(()=>b.classList.remove('show'),2600);
}
function ultSubmit(){
  const s=ultState;
  if(!s||!s.active||s.locked||s.paused||!s.input) return;
  let u; try{ u=BigInt(s.input); }catch(e){ return; }
  s.locked=true;
  const q=s.q;
  if(u===BigInt(q.ans)){
    const t=(Date.now()-q.qStart)/1000;
    // v1.1.3：前70关不累积蓝条（直面火焰），第71关起才积累
    if(s.stage>=ULT_BLUE_UNLOCK){
      const baseGain=ultBlueGain(t);
      const blueBoost=(s.skill==='winter')?1+winterBlueRate(s.skillLevel)/100:1;
      s.blue+=baseGain*blueBoost;
      while(s.blue>=100){ s.blue-=100; s.ice++; }
      // v2.0.0 黄牌警告：积累速度为蓝条的指定百分比，蓄满得1次锁血机会
      if(s.skill==='autumn'){
        s.yellow+=baseGain*autumnRate(s.skillLevel)/100;
        while(s.yellow>=100){ s.yellow-=100; s.yellowCharges++; }
      }
    }
    s.lockedQuestion=false;
    s.stage++;
    // v2.5.0：答对扔炸弹 + 音效；每过 10 关螃蟹不服气地喊话
    secretThrow('ultHeroFighter','ultCrabFighter','💣',null,'#ffd54f');
    AudioSys.sfx('bomb');
    if(s.stage%10===0) ultCrabTalk();
    // 两段式：在切下一题的瞬间，题目先隐藏，再执行保存退出或暂停（不提前透题）
    if(s.saveArmed || s.pauseArmed){
      const goSave=s.saveArmed;
      s.q=ultNewProblemDedup(s.stage);
      s.input=''; s.locked=false;
      ultWriteSave(s);                       // v1.1.2 自动存档
      ultProblemEl.style.visibility='hidden';
      if(goSave){ ultSaveAndExit(); }
      else{ ultApplyPause(); }
      return;
    }
    s.q=ultNewProblemDedup(s.stage);
    s.input='';
    s.locked=false;
    ultWriteSave(s);                         // v1.1.2 每答对一题自动存档，杀后台也能续
    ultRender();
  }else{
    // v2.5.0：答错挨飞刀 + 音效
    secretThrow('ultCrabFighter','ultHeroFighter','🔪',null,'#ff6b6b');
    AudioSys.sfx('knife');
    // v2.0.0 黄牌锁血：本题内螃蟹不造成任何伤害（含答错扣血）
    if(!s.lockedQuestion){
      s.hp=Math.max(0,s.hp-25);
      if(s.hp<=0){ ultFinish(); return; }
    }
    ultWriteSave(s);                         // v1.1.2 扣血后同步存档
    // 🔥 未被冰熄灭时答错：提示上一个答案比正确答案大/小（仅本次，2秒）
    if(q.special&&!q.revealed){
      const hint=u>BigInt(q.ans)?'上一个答案比正确答案大了':'上一个答案比正确答案小了';
      ultInputEl.textContent=hint;
      ultInputEl.classList.add('hint');
      // v1.1.4：2秒后清除提示时，必须确认仍是同一道题，否则会覆盖新题的输入显示
      setTimeout(()=>{
        if(ultState===s&&s.q===q&&ultInputEl.classList.contains('hint')){
          ultInputEl.classList.remove('hint'); ultInputEl.textContent=s.input||' ';
        }
      },2000);
    }
    s.input='';
    s.locked=false;
    ultRender();
  }
}
function ultRender(){
  const s=ultState; if(!s) return;
  ultStageEl.textContent=s.stage;
  const pct=s.hp/ultMaxLife(s)*100;
  ultHpFill.style.width=pct+'%';
  ultHpPct.textContent=pct.toFixed(1)+'%';           // 终极挑战红条精确 0.1%
  // v1.1.3：前70关蓝条白字提示解锁条件，第71关起显示百分比
  if(s.stage<ULT_BLUE_UNLOCK){
    ultBlueFill.style.width='0%';
    ultBluePct.textContent='🔒';
  }else{
    ultBlueFill.style.width=Math.min(100,s.blue)+'%';
    ultBluePct.textContent=Math.round(s.blue)+'%';      // 蓝条精确 1%
  }
  const bonus=ultEffectiveBonus(s);
  ultBonusEl.textContent='敌方加成：🔪'+(bonus>=0?'+':'')+bonus.toFixed(1)+'%';
  if(ultAllyBonus){
    ultAllyBonus.style.display=s.skill==='spring'?'':'none';
    if(s.skill==='spring') ultAllyBonus.textContent='我方加成：+'+springHpPct(s.skillLevel).toFixed(1)+'%';
  }
  if(ultCatReduction){
    ultCatReduction.style.display=s.skill==='summer'?'':'none';
    if(s.skill==='summer') ultCatReduction.textContent='🐈 减免：-'+summerReduce(s.skillLevel).toFixed(2)+'/秒';
  }
  if(ultYellowWrap){
    ultYellowWrap.style.display=s.skill==='autumn'?'flex':'none';
    if(s.skill==='autumn'){
      if(s.stage<ULT_BLUE_UNLOCK){ ultYellowFill.style.width='0%'; ultYellowPct.textContent='🔒'; }
      else{ ultYellowFill.style.width=Math.min(100,s.yellow)+'%'; ultYellowPct.textContent=Math.round(s.yellow)+'%'; }
    }
  }
  ultIceCount.textContent=s.ice;
  if(ultIceBtn) ultIceBtn.disabled=!(s.q&&s.q.special&&!s.q.revealed&&s.ice>0);
  if(ultYellowCount) ultYellowCount.textContent=s.yellowCharges;
  if(ultYellowBtn) ultYellowBtn.disabled=!(s.skill==='autumn'&&s.yellowCharges>0);
  if(!ultInputEl.classList.contains('hint')) ultInputEl.textContent=s.input||' ';
  ultProblemEl.innerHTML=ultProblemHTML(s.q);
  fitProblemLine(ultProblemEl,10);             // v2.1.0：终极挑战算式同样强制单行
}
/* ---------- 两段式：保存退出 / 暂停 ---------- */
function ultResetOps(){
  const s=ultState; if(!s) return;
  s.saveArmed=false;s.pauseArmed=false;
  if(ultSaveBtn) ultSaveBtn.classList.remove('armed');
  if(ultPauseBtn) ultPauseBtn.classList.remove('armed');
}
function ultSaveAndExit(){
  const s=ultState;
  if(!s||!s.active) return;
  s.active=false;
  clearInterval(ultTick); ultTick=null;
  ultResetOps();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  ultWriteSave(s,'saved');   // v1.1.5：显式保存退出标记为可续档
  if(ultPausePanel) ultPausePanel.style.display='none'; // v2.2.7：暂停中退出时收起面板
  ultScreen.style.display='none';
  const cb=document.querySelector('.coin-badge'); if(cb) cb.style.display='';
  startScreen.style.display='flex';
  initStartDecor();renderCoins();ultRenderBest();
}
function ultApplyPause(force){
  const s=ultState;
  if(!s||!s.active||s.paused) return;
  s.pauseImmediate=!!force;
  s.paused=true;
  ultWriteSave(s,'paused');   // v1.1.5：暂停离场标记为可续档
  s.saveArmed=false;s.pauseArmed=false;
  if(ultSaveBtn) ultSaveBtn.classList.remove('armed');
  if(ultPauseBtn) ultPauseBtn.classList.remove('armed');
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  ultProblemEl.style.visibility='hidden';
  ultKeyboard.style.display='none';
  if(ultIceBtn) ultIceBtn.style.display='none';
  if(ultYellowBtn) ultYellowBtn.style.display='none';
  if(ultSaveBtn) ultSaveBtn.style.display='none';
  if(ultPauseBtn) ultPauseBtn.style.display='none';
  if(ultPausePanel) ultPausePanel.style.display='flex';
}
function ultResume(){
  const s=ultState; if(!s||!s.paused) return;
  s.paused=false;
  ultProblemEl.style.visibility='';
  ultKeyboard.style.display='';
  if(ultIceBtn) ultIceBtn.style.display='';
  if(ultSaveBtn) ultSaveBtn.style.display='none';   // v2.5.0：保存退出并入 ⏸️
  if(ultPauseBtn) ultPauseBtn.style.display='';
  if(ultYellowBtn) ultYellowBtn.style.display=(ultState.skill==='autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=(ultState.skill==='autumn')?'flex':'none';
  if(ultWinterFlash) ultWinterFlash.classList.remove('flash');
  if(ultPausePanel) ultPausePanel.style.display='none';
  // v2.5.0：立即暂停——同关同题，扣掉相当于答错 3 次的血（75）
  if(s.pauseImmediate && settings.pauseNow){
    s.hp=Math.max(0,s.hp-75);
    if(s.hp<=0){ ultFinish(); return; }
  }else{
    s.q=ultNewProblemDedup(s.stage);
  }
  s.pauseImmediate=false;
  s.input='';s.locked=false;
  ultWriteSave(s,'active');   // v1.1.5：继续后恢复"进行中"标记
  ultRender();
  startTime=Date.now();
}
function ultFinish(){
  const s=ultState;
  if(!s||!s.active) return;
  AudioSys.music('');                              // v2.5.0：挑战结束停音乐
  s.active=false;
  clearInterval(ultTick); ultTick=null;
  ultResetOps();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  const meta=ultLoad();
  const reached=s.stage;
  if(reached>meta.maxStage) meta.maxStage=reached;
  const gain=ultGrantRewards(reached,false);   // v2.0.0：正常结算保底1水晶
  meta.stage=0;
  meta.save=null;
  meta.lastPlayDay=ultDayKey();   // v1.2.0：结算消耗当日机会
  ultSave(meta);
  ultScreen.style.display='none';
  const cb=document.querySelector('.coin-badge'); if(cb) cb.style.display='';
  const ur=document.getElementById('ultResultScreen');
  document.getElementById('ultResultStage').textContent=reached;
  document.getElementById('ultResultBest').textContent='最高纪录：第 '+meta.maxStage+' 关';
  document.getElementById('ultResultReward').textContent='🪙 +'+gain.coins+' · 💎 +'+gain.crystals;
  document.getElementById('ultCooldown').textContent='明日凌晨 3:00 刷新挑战机会 · '+ultNextResetText();
  ur.style.display='flex';
  ultRenderBest();
}

/* ---------- 事件绑定 ---------- */
if(ultSaveBtn) ultSaveBtn.addEventListener('click',()=>{
  const s=ultState; if(!s||!s.active||s.paused) return;
  if(!s.saveArmed){ s.saveArmed=true; ultSaveBtn.classList.add('armed'); if(s.pauseArmed){s.pauseArmed=false;ultPauseBtn.classList.remove('armed');} showOpTip(ultSaveBtn,PAUSE_NOTE); } // v2.2.7：退出键冒气泡
  else { s.saveArmed=false; ultSaveBtn.classList.remove('armed'); }   // 变黄未生效再点 = 取消
});
if(ultPauseBtn) ultPauseBtn.addEventListener('click',()=>{
  const s=ultState; if(!s||!s.active||s.paused) return;
  if(settings.pauseNow){ ultApplyPause(true); return; }
  // v1.1.4：与保存退出一致——首点变黄待生效、再点取消；只在切下一题时才真正暂停
  if(!s.pauseArmed){ s.pauseArmed=true; ultPauseBtn.classList.add('armed'); if(s.saveArmed){s.saveArmed=false;ultSaveBtn.classList.remove('armed');} showOpTip(ultPauseBtn,PAUSE_NOTE); } // v2.2.7：暂停键冒气泡
  else { s.pauseArmed=false; ultPauseBtn.classList.remove('armed'); }
});
if(ultIceBtn) ultIceBtn.addEventListener('click',ultUseIce);
if(ultYellowBtn) ultYellowBtn.addEventListener('click',ultUseYellow);
const ultResumeBtn=document.getElementById('ultResumeBtn');
if(ultResumeBtn) ultResumeBtn.addEventListener('click',ultResume);
const ultPauseQuitBtn=document.getElementById('ultPauseQuitBtn');
if(ultPauseQuitBtn) ultPauseQuitBtn.addEventListener('click',ultSaveAndExit); // v2.2.7：暂停中保存进度并退出
if(document.getElementById('modeUltimate')) document.getElementById('modeUltimate').addEventListener('click',()=>{
  const meta=ultLoad();
  // v1.2.0：有存档优先续玩（不占新机会）；无存档先确认"今日还有1次挑战机会"
  if(meta.save){
    const st=meta.save.stage;
    ultShowModal('发现未完成的挑战','上次停在第 '+st+' 关，进度已保存。继续吗？',[
      {label:'继续第 '+st+' 关',primary:true,fn:()=>ultStart(true)},
      {label:'重新开始（覆盖旧进度）',fn:()=>{ ultGrantRewards(st,true); ultStart(false); }},
      {label:'返回主页面',fn:()=>{}}   // v2.3.2：补取消键，可回主页面不消耗挑战次数
    ]);
  }
  else if(ultCanPlay()){
    ultShowModal('终极挑战','今日还有 1 次挑战机会，确认开始吗？',[
      {label:'开始挑战',primary:true,fn:()=>ultStart(false)},
      {label:'取消',fn:()=>{}}
    ]);
  }
  else ultToast('今日挑战机会已用完，'+ultNextResetText());
});
if(document.getElementById('ultResultBack')) document.getElementById('ultResultBack').addEventListener('click',()=>{
  document.getElementById('ultResultScreen').style.display='none';
  startScreen.style.display='flex';initStartDecor();renderCoins();ultRenderBest();
});
 ultRenderBest();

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
      if(!isFinite(secretState.playerHP)||secretState.playerHP>1000.5) addSignal('hpRange');
    }
    if(typeof ultState!=='undefined'&&ultState&&ultState.active){
      if(!isFinite(ultState.hp)||ultState.hp>ULT_MAX_LIFE+0.5) addSignal('hpRange');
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

/* ================= 初始化 ================= */
initKeyboard();   // 默认按 calc 渲染，进游戏时会重新初始化
initStartDecor();
secretInitKeyboard();
// v7.0：页面加载即执行每日衰减并渲染金币
(function initV7(){
  const v7=applyDailyDecay(loadV7(),Date.now());
  saveV7(v7);
  seasonLoad();      // v2.0.0：赛季切换时重置全部技能等级
  renderCoins();
})();
Guard.init();   // v1.1.0：启动防外挂（生命周期监听/心跳/检测/重启补扣）
// v1.1.5：页面重新加载（=app 被杀后重进）时，未暂停/未显式保存的存档视为弃权
if(ultCheckAbandon()){
  const g=ultLastAbandonGain||{coins:0,crystals:0};
  ultToast('检测到未暂停直接退出，本次挑战已作废 · 🪙+'+g.coins+' · 💎+'+g.crystals);
  ultRenderBest();
}
/* DBG_CONSOLE_JS_START */
/* ================= v2.2.4 调试控制台 =================
   游戏内：连点标题 5 下 / Ctrl+Shift+D；外部：window.MathBrainDebug（供 MCP 驱动） */
let debugFastMode=false;
let dbgAutoRunning=false;
var dbgSeasonOverride='';      // v2.2.6：''=跟随日期，或 spring/summer/autumn/winter
var dbgUltUnlimited=false;     // v2.2.6：终极挑战无限次数
let dbgSecretRunning=false,dbgUltRunning=false;
let dbgBattleDelay=0;   // v2.2.7：秘境/挑战自动答题间隔（毫秒）
const dbgForce={kind:'',side:'',special:false,double:false};
const DBG_LOG=[];
function dbgLog(msg){
  const s=String(msg), t=new Date().toTimeString().slice(0,8);
  DBG_LOG.push('['+t+'] '+s);
  if(DBG_LOG.length>200) DBG_LOG.shift();
  const el=document.getElementById('dbgLog');
  if(el){ el.textContent=DBG_LOG.join('\n'); el.scrollTop=el.scrollHeight; }
  console.log('[DBG] '+s);
}
function dbgStatus(){
  return '模式='+currentMode+' · 难度='+currentDifficulty+' · 关卡='+currentStage+
    '(内容'+contentFromDisplay(currentStage)+') · 题目='+(currentProblem||'-')+
    ' · 答案='+(currentAnswer===undefined?'-':String(currentAnswer))+
    ' · 生命='+life.toFixed(1)+' · 分数='+score+' · 自动='+(dbgAutoRunning?'运行中':'停止');
}
function dbgRefresh(){
  const s=document.getElementById('dbgStatus'); if(s) s.textContent=dbgStatus();
  const l=document.getElementById('dbgLog'); if(l) l.textContent=DBG_LOG.join('\n');
  const c=document.getElementById('dbgCurNow');
  if(c){
    try{
      const v7=loadV7();
      c.textContent='持有：🪙 金币 '+v7.coins+' · 🔑 钥匙 '+v7.keys+' · 💎 水晶 '+v7.crystals;
    }catch(e){ c.textContent='持有：读取失败'; }
  }
}
function dbgOpen(){
  const m=document.getElementById('dbgModal'); if(!m) return;
  m.style.display='flex'; dbgRefresh();
}
function dbgClose(){ const m=document.getElementById('dbgModal'); if(m) m.style.display='none'; }
function dbgJump(stage,mode,diff,fromStart){
  currentMode=mode||currentMode;
  currentDifficulty=diff||currentDifficulty;
  fromStartRun=!!fromStart;
  const st=Math.max(1,Math.floor(Number(stage)||1));
  startScreen.style.display='none'; resultScreen.style.display='none'; gameScreen.style.display='flex';
  startStage=st;currentStage=st;
  score=skippedScore(st);streak=st-1;wrongStreak=0;
  life=MAX_LIFE;currentInput='';answerLocked=false;gameActive=true;
  noSpecialCount=0;noDoubleExpCount=0;
  resetQuitBtn();resetPauseAll();
  updateUI();generateProblem();initKeyboard();
  if(lifeInterval) clearInterval(lifeInterval);
  lifeInterval=setInterval(()=>decreaseLife(Guard.splitMult()),250);
  startTime=Date.now();updateTimer();
  dbgLog('跳转到 '+currentMode+' / '+currentDifficulty+' 第 '+st+' 关');
  dbgRefresh();
  return dbgStatus();
}
function dbgSetStage(stage){
  const st=Math.max(1,Math.floor(Number(stage)||1));
  currentStage=st;startTime=Date.now();generateProblem();updateUI();dbgRefresh();
  return dbgStatus();
}
function dbgStepAnswer(correct){
  if(!gameActive) return false;
  answerLocked=false;
  if(correct===undefined) correct=Math.random()<0.5;
  if(currentMode==='eq'){
    // v2.3.0 解方程：正确=按解填框（重根补 N/A）；错误=篡改第一个数字框
    const n=eqInputs.length;
    eqInputs=eqInputs.map(()=>'' );
    for(let i=0;i<n;i++) eqInputs[i]= i<eqRoots.length ? String(eqRoots[i]) : 'N/A';
    if(!correct&&eqRoots.length>0) eqInputs[0]=String(eqRoots[0]+1);
    eqRenderBoxes();
    checkAnswer();
    return true;
  }
  if(currentMode==='sys'){
    // v2.4.0 方程组：正确=逐框填解；错误=篡改第一个未知数
    sysInputs=sysInputs.map((_,i)=>String(sysSol[i]+(correct||i!==0?0:1)));
    sysRenderBoxes();
    checkAnswer();
    return true;
  }
  if(currentMode==='calc'){
    currentInput=correct?String(currentAnswer):String(BigInt(currentAnswer)+1n);
  }else{
    currentInput=correct?String(currentAnswer):(currentAnswer==='>'?'<':currentAnswer==='<'?'>':'<');
  }
  checkAnswer();
  return true;
}
async function dbgAutoPlay(n,opt){
  opt=opt||{};
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgAutoRunning=true;
  let done=0,errors=0;
  dbgLog('自动答题开始: '+total+' 题 / '+mode+' / 间隔'+delay+'ms');
  for(let i=0;i<total && dbgAutoRunning;i++){
    try{
      const correct=mode==='correct'?true:mode==='wrong'?false:Math.random()<0.5;
      if(dbgStepAnswer(correct)) done++;
    }catch(e){ errors++; dbgLog('自动答题异常: '+(e&&e.message||e)); }
    await new Promise(r=>setTimeout(r,delay));
  }
  debugFastMode=oldFast; dbgAutoRunning=false;
  dbgLog('自动答题结束: '+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,status:dbgStatus()};
}
function dbgStopAuto(){ dbgAutoRunning=false; dbgLog('自动答题已停止'); dbgRefresh(); return dbgStatus(); }
function dbgSetForce(opts){
  opts=opts||{};
  dbgForce.kind=opts.kind||'';
  dbgForce.side=opts.side||'';
  dbgForce.special=!!opts.special;
  dbgForce.double=!!opts.double;
  dbgLog('强制题型: '+JSON.stringify(dbgForce));
  return JSON.stringify(dbgForce);
}
function dbgSetLife(pct){
  const p=Math.max(0,Math.min(100,Number(pct)||0));
  life=MAX_LIFE*p/100;updateUI();dbgRefresh();
  return '生命='+life.toFixed(1);
}
// v2.2.5：任意数量货币（金币/钥匙/水晶），可增减、设为指定值、清零
const DBG_CUR_LABEL={coins:'金币',keys:'钥匙',crystals:'水晶'};
function dbgCurType(type){ return (type==='keys'||type==='crystals')?type:'coins'; }
function dbgCurNum(n){
  let v=Number(n);
  if(!Number.isFinite(v)) v=0;
  v=Math.trunc(v);
  return Math.max(-Number.MAX_SAFE_INTEGER,Math.min(Number.MAX_SAFE_INTEGER,v));
}
function dbgCurrency(type,n,mode){
  type=dbgCurType(type);
  const delta=dbgCurNum(n);
  const v7=loadV7();
  const before=Math.max(0,Math.floor(Number(v7[type])||0));
  let after=before;
  if(mode==='set') after=delta;
  else if(mode==='zero') after=0;
  else after=before+delta;
  after=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,after));
  v7[type]=after;
  saveV7(v7);
  renderCoins();
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  const verb=mode==='set'?'设为':mode==='zero'?'清零':'增减';
  dbgLog('货币['+DBG_CUR_LABEL[type]+'] '+verb+' '+delta+'：'+before+' → '+after);
  dbgRefresh();
  return {type:type,before:before,after:after};
}
function dbgAddCoins(n){
  dbgCurrency('coins',n,'add');
  return dbgStatus();
}
/* v2.2.6：赛季 / 等级 / 秘境 / 终极挑战 */
function dbgSetSeason(id){
  dbgSeasonOverride=SEASONS.some(s=>s.id===id)?id:'';
  const sel=document.getElementById('dbgSeason'); if(sel) sel.value=dbgSeasonOverride;
  const si=seasonInfo();
  try{ if(typeof renderSeasonPanel==='function') renderSeasonPanel(); }catch(e){}
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  dbgLog('赛季='+(dbgSeasonOverride||'跟随日期')+' → '+si.name+'·'+si.skill+' Lv.'+si.level);
  dbgRefresh();
  return {season:dbgSeasonOverride||'auto',name:si.name,skill:si.skill,level:si.level};
}
function dbgSetLevels(o){
  o=o||{};
  const v7=loadV7();
  if(o.pet!==undefined&&o.pet!==null&&o.pet!==''){
    v7.petLevel=Math.max(1,Math.floor(Number(o.pet)||1));
  }
  saveV7(v7);
  const st=seasonLoad(),changed=[];
  SEASONS.forEach(s=>{
    const v=o[s.id];
    if(v!==undefined&&v!==null&&v!==''){
      const lv=Math.max(1,Math.floor(Number(v)||1));
      st.levels[s.id]=lv;changed.push(s.id+':'+lv);
    }
  });
  seasonSave(st);
  const sync=(id,v)=>{ const el=document.getElementById(id); if(el) el.value=v; };
  sync('dbgPetLv',v7.petLevel);
  SEASONS.forEach(s=>sync('dbgLv'+s.id.charAt(0).toUpperCase()+s.id.slice(1),st.levels[s.id]));
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof renderSeasonPanel==='function') renderSeasonPanel(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  renderCoins();
  dbgLog('等级已改：猫 Lv.'+v7.petLevel+' · '+(changed.join(' ')||'技能未改'));
  dbgRefresh();
  return {pet:v7.petLevel,levels:st.levels,changed:changed};
}
function dbgSetUltUnlimited(on){
  dbgUltUnlimited=!!on;
  dbgLog('终极挑战无限次数：'+(dbgUltUnlimited?'开启':'关闭'));
  dbgRefresh();
  return dbgUltUnlimited;
}
function dbgUltStart(fresh){
  if(fresh){ const meta=ultLoad(); meta.save=null; meta.stage=0; ultSave(meta); }
  ultStart(false);
  return {active:!!(ultState&&ultState.active),stage:ultState?ultState.stage:0,canPlay:ultCanPlay()};
}
function dbgSecretStart(k){
  const st=Math.max(1,Math.floor(Number(k)||1));
  secretStartLevel(st);
  return {active:!!(secretState&&secretState.active),level:secretState?secretState.level:0};
}
const dbgSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function dbgSecretAuto(n,opt){
  opt=opt||{};
  if(!secretState||!secretState.active){
    const el=document.getElementById('dbgSecretStage');
    dbgSecretStart(el?el.value:1);
  }
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgSecretRunning=true;
  let done=0,errors=0,guard=0;
  dbgLog('秘境自动答题开始：'+total+' 题 / '+mode);
  while(done<total && guard++<total*60){
    const s=secretState;
    if(!s||!s.active||!dbgSecretRunning) break;
    if(s.locked||!s.q){ await dbgSleep(15); continue; }
    try{
      const ans=BigInt(s.q.answer);
      s.input=(mode==='wrong')?String(ans+1n):((mode==='random'&&Math.random()<0.5)?String(ans+1n):String(ans));
      secretSubmit(); done++;
    }catch(e){ errors++; dbgLog('秘境答题异常：'+(e&&e.message||e)); }
    await dbgSleep(delay);
  }
  dbgSecretRunning=false; debugFastMode=oldFast;
  dbgLog('秘境自动答题结束：'+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,active:!!(secretState&&secretState.active),level:secretState?secretState.level:0};
}
async function dbgUltAuto(n,opt){
  opt=opt||{};
  if(!ultState||!ultState.active) dbgUltStart(false);
  const total=Math.max(1,Math.min(100000,Math.floor(Number(n)||1)));
  const mode=opt.answer||'correct';
  const delay=Math.max(0,Number(opt.delay!==undefined?opt.delay:dbgBattleDelay)||0); // v2.2.7：可设任意毫秒
  const oldFast=debugFastMode; debugFastMode=true; dbgUltRunning=true;
  let done=0,errors=0;
  dbgLog('终极挑战自动答题开始：'+total+' 题 / '+mode);
  for(let i=0;i<total && dbgUltRunning;i++){
    const s=ultState;
    if(!s||!s.active) break;
    let g=0; while(s.locked && g++<200){ await dbgSleep(10); }
    if(s.locked){ errors++; break; }
    try{
      const ans=BigInt(s.q.ans);
      s.input=(mode==='wrong')?String(ans+1n):((mode==='random'&&Math.random()<0.5)?String(ans+1n):String(ans));
      ultSubmit(); done++;
    }catch(e){ errors++; dbgLog('终极答题异常：'+(e&&e.message||e)); }
    await dbgSleep(delay);
  }
  dbgUltRunning=false; debugFastMode=oldFast;
  dbgLog('终极挑战自动答题结束：'+done+' 题 / 异常 '+errors);
  dbgRefresh();
  return {done:done,errors:errors,active:!!(ultState&&ultState.active),stage:ultState?ultState.stage:0};
}
function dbgSetBattleDelay(ms){
  if(ms!==undefined){
    dbgBattleDelay=Math.max(0,Number(ms)||0);
    const el=document.getElementById('dbgBattleDelay'); if(el) el.value=dbgBattleDelay;
    dbgLog('秘境/挑战答题间隔：'+dbgBattleDelay+' ms');dbgRefresh();
  }
  return dbgBattleDelay;
}
function dbgStopBattles(){
  dbgSecretRunning=false;dbgUltRunning=false;dbgAutoRunning=false;
  dbgLog('所有自动答题已停止');dbgRefresh();
}
function dbgExportSaves(){
  const o={};
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k && k.indexOf('mathbrain_')===0) o[k]=localStorage.getItem(k);
  }
  return JSON.stringify(o);
}
function dbgImportSaves(txt){
  try{
    const o=JSON.parse(txt); let n=0;
    Object.keys(o).forEach(k=>{ if(k.indexOf('mathbrain_')===0){ localStorage.setItem(k,o[k]); n++; } });
    dbgLog('导入存档 '+n+' 项'); dbgRefresh();
    return {ok:true,count:n};
  }catch(e){ dbgLog('导入失败: '+e.message); return {ok:false,error:e.message}; }
}
function dbgClearSaves(){
  let n=0;
  Object.keys(localStorage).filter(k=>k.indexOf('mathbrain_')===0).forEach(k=>{localStorage.removeItem(k);n++;});
  dbgLog('清除存档 '+n+' 项'); dbgRefresh(); return {cleared:n};
}
function dbgSelfTest(){
  const res=[];
  function t(name,cond){ res.push((cond?'PASS ':'FAIL ')+name); }
  t('版本号 v2.5.0',GAME_VERSION==='2.5.0');
  const oldDiff=currentDifficulty, oldMode=currentMode, oldStage=currentStage, oldFast=debugFastMode;
  currentDifficulty='easy';currentMode='calc';currentStage=300;debugFastMode=true;
  let err=0;
  for(let i=0;i<100;i++){ try{ generateProblem(); }catch(e){ err++; } }
  t('简单心算 300 关连续出题 100 次无异常',err===0);
  dbgForce.side='A';
  let aOk=true;
  for(let i=0;i<30;i++){
    const s=bandBufferStage(300,30,CALC_BAND_ENDS);
    if(s<21||s>30) aOk=false;
  }
  t('缓冲带强制 A 区',aOk);
  dbgForce.side='B';
  let bOk=true;
  for(let i=0;i<30;i++){
    const s=bandBufferStage(300,30,CALC_BAND_ENDS);
    if(s<31||s>40) bOk=false;
  }
  t('缓冲带强制 B 区',bOk);
  dbgForce.side='';dbgForce.kind='';
  currentDifficulty=oldDiff;currentMode=oldMode;currentStage=oldStage;debugFastMode=oldFast;
  res.forEach(dbgLog);
  return {pass:res.filter(x=>x.indexOf('PASS')===0).length,fail:res.filter(x=>x.indexOf('FAIL')===0).length,detail:res};
}
function dbgInit(){
  const m=document.getElementById('dbgModal'); if(!m) return;
  const bind=(id,ev,fn)=>{ const el=document.getElementById(id); if(el) el.addEventListener(ev,fn); };
  bind('dbgClose','click',dbgClose);
  bind('dbgJump','click',()=>dbgJump(+document.getElementById('dbgStage').value,
    document.getElementById('dbgMode').value,document.getElementById('dbgDiff').value,
    document.getElementById('dbgFromStart').checked));
  bind('dbgSetStage','click',()=>dbgSetStage(+document.getElementById('dbgStage').value));
  bind('dbgAutoStart','click',()=>dbgAutoPlay(+document.getElementById('dbgAutoN').value,
    {answer:document.getElementById('dbgAutoMode').value,delay:+document.getElementById('dbgAutoDelay').value}));
  bind('dbgAutoStop','click',dbgStopAuto);
  bind('dbgForceApply','click',()=>dbgSetForce({
    kind:document.getElementById('dbgForceKind').value,
    side:document.getElementById('dbgForceSide').value,
    special:document.getElementById('dbgForceSpecial').checked,
    double:document.getElementById('dbgForceDouble').checked
  }));
  bind('dbgForceClear','click',()=>{dbgSetForce({});dbgLog('已清除强制题型');});
  bind('dbgLife','click',()=>dbgSetLife(+document.getElementById('dbgLifePct').value));
  const curType=()=>document.getElementById('dbgCurType').value;
  const curN=()=>document.getElementById('dbgCurN').value;
  bind('dbgCurAdd','click',()=>dbgCurrency(curType(),curN(),'add'));
  bind('dbgCurSet','click',()=>dbgCurrency(curType(),curN(),'set'));
  bind('dbgCurZero','click',()=>dbgCurrency(curType(),0,'zero'));
  document.querySelectorAll('[data-cur-quick]').forEach(b=>{
    b.addEventListener('click',()=>dbgCurrency(curType(),b.getAttribute('data-cur-quick'),'add'));
  });
  bind('dbgExport','click',()=>{const s=dbgExportSaves();dbgLog('存档导出('+s.length+'字符): '+s.slice(0,300)+(s.length>300?'…':''));});
  bind('dbgImport','click',()=>dbgImportSaves(document.getElementById('dbgImportText').value));
  bind('dbgClear','click',()=>dbgClearSaves());
  bind('dbgSelfTest','click',dbgSelfTest);
  bind('dbgSeason','change',()=>dbgSetSeason(document.getElementById('dbgSeason').value));
  bind('dbgSetLevels','click',()=>dbgSetLevels({
    pet:document.getElementById('dbgPetLv').value,
    spring:document.getElementById('dbgLvSpring').value,
    summer:document.getElementById('dbgLvSummer').value,
    autumn:document.getElementById('dbgLvAutumn').value,
    winter:document.getElementById('dbgLvWinter').value
  }));
  bind('dbgUltUnlimited','change',e=>dbgSetUltUnlimited(e.target.checked));
  bind('dbgSecretStart','click',()=>dbgSecretStart(document.getElementById('dbgSecretStage').value));
  bind('dbgSecretAuto','click',()=>dbgSecretAuto(+document.getElementById('dbgBattleAutoN').value,
    {answer:document.getElementById('dbgBattleAutoMode').value,delay:+document.getElementById('dbgBattleDelay').value}));
  bind('dbgUltStart','click',()=>dbgUltStart(document.getElementById('dbgUltFresh').checked));
  bind('dbgUltAuto','click',()=>dbgUltAuto(+document.getElementById('dbgBattleAutoN').value,
    {answer:document.getElementById('dbgBattleAutoMode').value,delay:+document.getElementById('dbgBattleDelay').value}));
  bind('dbgBattleDelay','change',e=>dbgSetBattleDelay(e.target.value));
  bind('dbgBattleStop','click',dbgStopBattles);
  const title=document.getElementById('mainTitle');
  if(title){
    // v2.2.5：2 秒内连点标题 5 下打开控制台（比长按更省事，误触也不会误开）
    let clicks=0,first=0;
    title.addEventListener('click',()=>{
      const now=Date.now();
      if(!clicks || now-first>2000){ clicks=0; first=now; }
      clicks++;
      if(clicks>=5){ clicks=0; first=0; dbgOpen(); }
    });
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey && e.shiftKey && (e.key==='D'||e.key==='d')){ e.preventDefault(); dbgOpen(); }
  });
}
window.addEventListener('DOMContentLoaded',dbgInit);
window.MathBrainDebug={
  version:GAME_VERSION,
  open:dbgOpen,close:dbgClose,status:dbgStatus,log:dbgLog,
  jump:dbgJump,setStage:dbgSetStage,step:dbgStepAnswer,auto:dbgAutoPlay,stop:dbgStopAuto,
  force:dbgSetForce,setLife:dbgSetLife,addCoins:dbgAddCoins,currency:dbgCurrency,
  setSeason:dbgSetSeason,setLevels:dbgSetLevels,ultUnlimited:dbgSetUltUnlimited,
  ultStart:dbgUltStart,secretStart:dbgSecretStart,secretAuto:dbgSecretAuto,
  ultAuto:dbgUltAuto,stopBattles:dbgStopBattles,setBattleDelay:dbgSetBattleDelay,
  exportSaves:dbgExportSaves,importSaves:dbgImportSaves,clearSaves:dbgClearSaves,
  selfTest:dbgSelfTest,problem:()=>({problem:currentProblem,answer:String(currentAnswer),stage:currentStage,mode:currentMode}),
  forceFast:(on)=>{debugFastMode=!!on;return debugFastMode;}
};
dbgLog('调试控制台已就绪：连点标题 5 下 或 Ctrl+Shift+D / window.MathBrainDebug');
/* DBG_CONSOLE_JS_END */
