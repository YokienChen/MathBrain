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
