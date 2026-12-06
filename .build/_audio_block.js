/* ================= v2.5.2 音频：真实 BGM + 统一音效（音调可调） ================= */
/* 素材压缩：BGM 2:26 单声道 44.1k / 64kbps（1.15MB）；音效 32k 单声道 0.10s（6.5KB），均已内嵌 */
const AUDIO_SRC={bgm:'__BGM_B64__',sfx:'__SFX_B64__'};
function audioB64ToBuffer(uri){
  const s=uri.slice(uri.indexOf(',')+1);
  const bin=atob(s), n=bin.length, u=new Uint8Array(n);
  for(let i=0;i<n;i++) u[i]=bin.charCodeAt(i);
  return u.buffer;
}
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
    this.musicGain.gain.value=settings.music/100*0.50;
    this.sfxGain.gain.value=settings.sfx/100*0.85;
    this.voiceGain.gain.value=settings.voice/100*0.80;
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
  bgmRate(){ return Math.pow(2,(Number(settings.bgmPitch)||0)/12); },
  sfxRate(extra){ return Math.pow(2,(((Number(settings.sfxPitch)||10)-10)*0.6+(extra||0))/12); },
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
  /* 低沉炸弹：合成次声扫频 + 低频噪声尾，只在扔炸弹时叠加 */
  boom(){
    if(!this.ctx) return;
    const c=this.ctx,t=c.currentTime;
    const o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
    o.type='sine'; lp.type='lowpass'; lp.frequency.value=420;
    o.frequency.setValueAtTime(112,t);
    o.frequency.exponentialRampToValueAtTime(36,t+0.42);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.40,t+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.46);
    o.connect(lp); lp.connect(g); g.connect(this.sfxGain);
    o.start(t); o.stop(t+0.5);
    const len=Math.floor(c.sampleRate*0.3);
    const buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++){ const e=1-i/len; d[i]=(Math.random()*2-1)*e*e*e; }
    const n=c.createBufferSource(); n.buffer=buf;
    const nf=c.createBiquadFilter(); nf.type='lowpass'; nf.frequency.value=220;
    const ng=c.createGain(); ng.gain.value=0.5;
    n.connect(nf); nf.connect(ng); ng.connect(this.sfxGain); n.start(t);
  },
  sfx(name){
    if(!this.ensure()||settings.sfx<=0) return;
    if(name==='star'){ this.sample(this.sfxRate(0),0.60); }
    else if(name==='knife'){ this.sample(this.sfxRate(-3),0.45); }
    else if(name==='wrong'){ this.sample(this.sfxRate(-2),0.50); }
    else if(name==='bomb'){ this.sample(this.sfxRate(-6),0.35); this.boom(); }
    else { this.sample(this.sfxRate(2),0.40); }      /* click / 暂停 / 继续 / 其它 */
  },
  voice(kind){
    if(!this.ensure()||settings.voice<=0) return;
    if(kind==='cat'){
      this.sample(this.sfxRate(4),0.50,this.voiceGain,0);
      this.sample(this.sfxRate(2),0.32,this.voiceGain,0.14);
    }else{
      this.sample(this.sfxRate(-9),0.45,this.voiceGain,0);
    }
  },
  music(mode){
    mode=mode||'';
    if(mode===this.mode) return;
    this.mode=mode;
    this.stopBgm();
    if(!mode||settings.music<=0) return;
    if(!this.ensure()) return;
    if(this.buffers.bgm) this.startBgm();
  }
};
