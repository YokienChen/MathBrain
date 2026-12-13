/* ================= v2.5.2 音频：真实 BGM + 统一音效（音调可调） ================= */
/* 素材压缩：BGM 2:26 单声道 44.1k / 64kbps（1.15MB）；音效 32k 单声道 0.10s（6.5KB），均已内嵌 */
const AUDIO_SRC={bgm:'data:audio/mpeg;base64,{{asset:audio/bgm.mp3}}',sfx:'data:audio/wav;base64,{{asset:audio/sfx.wav}}'};
function audioB64ToBuffer(uri){
  const s=uri.slice(uri.indexOf(',')+1);
  const bin=atob(s), n=bin.length, u=new Uint8Array(n);
  for(let i=0;i<n;i++) u[i]=bin.charCodeAt(i);
  return u.buffer;
}
/* v2.5.3：出厂预设整体再压低 7dB（10^(-7/20)=0.4467）。滑条数值不变，只做引擎侧校准。 */
const GAIN_TRIM=Math.pow(10,-7/20);
const AudioSys={
  ctx:null,comp:null,bus:null,musicGain:null,sfxGain:null,voiceGain:null,
  buffers:{bgm:null,sfx:null},loading:null,loadFailed:false,
  bgmNode:null,mode:'',
  ensure(){
    if(this.ctx){
      if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
      return true;
    }
    try{
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
      const c=this.ctx=new AC();
      const comp=this.comp=c.createDynamicsCompressor();
      comp.threshold.value=-14; comp.knee.value=18; comp.ratio.value=3.2;
      comp.attack.value=0.01; comp.release.value=0.28;
      const bus=this.bus=c.createGain(); bus.gain.value=0.95;
      bus.connect(comp); comp.connect(c.destination);
      this.musicGain=c.createGain(); this.musicGain.connect(bus);
      this.sfxGain=c.createGain(); this.sfxGain.connect(bus);
      this.voiceGain=c.createGain(); this.voiceGain.connect(bus);
      this.sync();
      this.load();
      return true;
    }catch(e){ return false; }
  },
  sync(){
    if(!this.ctx) return;
    this.musicGain.gain.value=settings.music/100*0.60*GAIN_TRIM;
    this.sfxGain.gain.value=settings.sfx/100*0.85*GAIN_TRIM;
    // v3.0.1：语音（猫叫 / 螃蟹喊话）并入「音效」音量——原 voice 项已随语言设置在 v3.0.0 移除
    this.voiceGain.gain.value=settings.sfx/100*0.80*GAIN_TRIM;
    if(settings.music<=0){ this.stopBgm(); }
    else if(this.mode&&!this.bgmNode){ this.startBgm(); }
  },
  load(){
    if(this.loading||!this.ctx) return this.loading;
    const c=this.ctx;
    const dec=(uri)=>new Promise((res,rej)=>{
      let buf;
      try{ buf=audioB64ToBuffer(uri); }catch(e){ rej(e); return; }
      try{
        const p=c.decodeAudioData(buf);
        if(p&&p.then) p.then(res,rej); else c.decodeAudioData(buf,res,rej);
      }catch(e){ rej(e); }
    });
    this.loading=Promise.all([dec(AUDIO_SRC.bgm),dec(AUDIO_SRC.sfx)]).then((r)=>{
      this.buffers.bgm=r[0]; this.buffers.sfx=r[1];
      if(this.mode&&settings.music>0) this.startBgm();
    }).catch(()=>{ this.loadFailed=true; });
    return this.loading;
  },
  /* 音调换算：BGM 以原曲为 0（-5~+5 半音）；音效以原始音为 +10（-10~+10，往低调） */
  bgmRate(){ const v=Number(settings.bgmPitch); return Math.pow(2,(Number.isFinite(v)?v:0)/12); },
  // 注意：0 是合法档位，不能用 ||10 兜底
  // v2.5.3：0 档 = 素材原音高（素材本身已是 0.5 倍速保音高版），每档 1 个半音
  sfxRate(extra){ const v=Number(settings.sfxPitch); const p=Number.isFinite(v)?v:0; return Math.pow(2,(p+(extra||0))/12); },
  applyPitch(){
    if(this.bgmNode){ try{ this.bgmNode.playbackRate.value=this.bgmRate(); }catch(e){} }
  },
  startBgm(){
    if(!this.ctx||this.bgmNode||!this.mode||settings.music<=0) return;
    const b=this.buffers.bgm; if(!b) return;
    const s=this.ctx.createBufferSource();
    s.buffer=b; s.loop=true; s.playbackRate.value=this.bgmRate();
    s.connect(this.musicGain);
    try{ s.start(); }catch(e){ return; }
    this.bgmNode=s;
  },
  stopBgm(){
    if(!this.bgmNode) return;
    try{ this.bgmNode.stop(); }catch(e){}
    try{ this.bgmNode.disconnect(); }catch(e){}
    this.bgmNode=null;
  },
  /* v3.1.4：切屏回来时恢复当前模式的 BGM（mode 保留，节点被 visibilitychange 停掉） */
  resumeBgm(){
    if(this.mode&&settings.music>0&&!this.bgmNode) this.startBgm();
  },
  sample(rate,gain,dest,delay){
    if(!this.ctx||!this.buffers.sfx) return null;
    const c=this.ctx,t=c.currentTime+(delay||0);
    const s=c.createBufferSource(); s.buffer=this.buffers.sfx;
    s.playbackRate.value=rate;
    const g=c.createGain(); g.gain.value=gain;
    s.connect(g); g.connect(dest||this.sfxGain);
    try{ s.start(t); }catch(e){ return null; }
    return s;
  },
  /* v3.0.1：所有音效统一从这里进——extra 是相对半音偏移，自动叠加「音效音调」设置。
     新增音效一律用 sampleSfx，避免再出现「某个音效不吃音调」的问题。 */
  sampleSfx(extra,gain,dest,delay){ return this.sample(this.sfxRate(extra),gain,dest,delay); },
  /* 低沉炸弹：合成次声扫频 + 低频噪声尾，只在扔炸弹时叠加
     v3.0.1：整段合成音跟随「音效音调」——原先频率写死，调音调时只有 0.1s 素材在变，炸弹听感几乎不动 */
  boom(rate){
    if(!this.ctx) return;
    const r=(Number(rate)>0?Number(rate):1);
    const c=this.ctx,t=c.currentTime;
    const o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
    o.type='sine'; lp.type='lowpass'; lp.frequency.value=420*r;
    o.frequency.setValueAtTime(112*r,t);
    o.frequency.exponentialRampToValueAtTime(36*r,t+0.42);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.40,t+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.46);
    o.connect(lp); lp.connect(g); g.connect(this.sfxGain);
    o.start(t); o.stop(t+0.5);
    const len=Math.floor(c.sampleRate*0.3);
    const buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++){ const e=1-i/len; d[i]=(Math.random()*2-1)*e*e*e; }
    const n=c.createBufferSource(); n.buffer=buf;
    const nf=c.createBiquadFilter(); nf.type='lowpass'; nf.frequency.value=220*r;
    const ng=c.createGain(); ng.gain.value=0.5;
    n.playbackRate.value=r;
    n.connect(nf); nf.connect(ng); ng.connect(this.sfxGain); n.start(t);
  },
  sfx(name){
    if(!this.ensure()||settings.sfx<=0) return;
    if(name==='star'){ this.sampleSfx(0,0.60); }
    else if(name==='milestone'){ this.sampleSfx(4,0.30); }   // v4.4.1：10n 关庆祝音，对齐猫咪语音音高，不尖锐
    else if(name==='knife'){ this.sampleSfx(-3,0.45); }
    else if(name==='wrong'){ this.sampleSfx(-2,0.50); }
    else if(name==='bomb'){ this.sampleSfx(-6,0.35); this.boom(this.sfxRate(0)); }
    else { this.sampleSfx(2,0.40); }                 /* click / 暂停 / 继续 / 其它 */
  },
  voice(kind){
    if(!this.ensure()||settings.sfx<=0) return;      // v3.0.1：语音归音效音量管
    if(kind==='cat'){
      this.sampleSfx(4,0.50,this.voiceGain,0);
      this.sampleSfx(2,0.32,this.voiceGain,0.14);
    }else{
      this.sampleSfx(-9,0.45,this.voiceGain,0);
    }
  },
  music(mode){
    mode=mode||'';
    // v3.1.4：同模式但节点已被切屏停掉时也要重新启动；mode='' 必须真正 stop，不能被提前返回吞掉
    if(mode===this.mode && mode && this.bgmNode) return;
    this.mode=mode;
    this.stopBgm();
    if(!mode||settings.music<=0) return;
    if(!this.ensure()) return;
    if(this.buffers.bgm) this.startBgm();
  }
};
// 每次触摸都尝试恢复音频（部分 WebView 首次手势后仍可能被挂起）
window.addEventListener('pointerdown',()=>AudioSys.ensure());
document.addEventListener('touchstart',()=>AudioSys.ensure(),{passive:true});
/* v3.1.4：切到后台立即停 BGM，回来再按当前模式恢复；页面卸载同样停 */
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){ AudioSys.ensure(); AudioSys.resumeBgm(); }
  else AudioSys.stopBgm();
});
window.addEventListener('pagehide',()=>AudioSys.stopBgm());


