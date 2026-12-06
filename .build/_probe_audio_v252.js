window.addEventListener('load',function(){
  setTimeout(async function(){
    const out={};
    try{
      out.ensure=AudioSys.ensure();
      out.state=AudioSys.ctx&&AudioSys.ctx.state;
      const t0=Date.now();
      await AudioSys.load();
      out.loadMs=Date.now()-t0;
      const b=AudioSys.buffers.bgm, s=AudioSys.buffers.sfx;
      out.bgmDur=b?+b.duration.toFixed(2):null;
      out.bgmCh=b?b.numberOfChannels:null;
      out.bgmSR=b?b.sampleRate:null;
      out.sfxDur=s?+s.duration.toFixed(3):null;
      out.sfxSR=s?s.sampleRate:null;
      out.failed=!!AudioSys.loadFailed;
      settings.music=35; settings.bgmPitch=0;
      AudioSys.music('calc');
      await new Promise(r=>setTimeout(r,250));
      out.node=!!AudioSys.bgmNode;
      out.rate0=AudioSys.bgmNode?+AudioSys.bgmNode.playbackRate.value.toFixed(3):null;
      out.loop=AudioSys.bgmNode?AudioSys.bgmNode.loop:null;
      settings.bgmPitch=5; AudioSys.applyPitch();
      out.rateP5=AudioSys.bgmNode?+AudioSys.bgmNode.playbackRate.value.toFixed(3):null;
      settings.bgmPitch=-5; AudioSys.applyPitch();
      out.rateM5=AudioSys.bgmNode?+AudioSys.bgmNode.playbackRate.value.toFixed(3):null;
      settings.bgmPitch=0; AudioSys.applyPitch();
      out.sfxR={};
      [10,0,-5,-10].forEach(v=>{ settings.sfxPitch=v; out.sfxR[v]=+AudioSys.sfxRate(0).toFixed(3); });
      settings.sfxPitch=10;
      try{ AudioSys.sfx('star'); AudioSys.sfx('bomb'); AudioSys.voice('cat'); AudioSys.sfx('click'); out.playok=true; }catch(e){ out.playok=String(e); }
      settings.music=0; AudioSys.sync();
      out.stoppedAtZero=!AudioSys.bgmNode;
      settings.music=35; AudioSys.sync();
      await new Promise(r=>setTimeout(r,150));
      out.restarted=!!AudioSys.bgmNode;
      AudioSys.music('');
      out.stoppedOnMenu=!AudioSys.bgmNode;
    }catch(e){ out.err=String(e&&e.stack||e); }
    const d=document.createElement('div'); d.id='probe'; d.textContent='PROBE'+JSON.stringify(out);
    document.body.appendChild(d);
  },1200);
});
