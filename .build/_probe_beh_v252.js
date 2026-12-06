window.addEventListener('load',function(){
  setTimeout(async function(){
    const log={};
    try{
      const orig=AudioSys.sample.bind(AudioSys);
      let plays=[];
      AudioSys.sample=function(rate,gain,dest,delay){ plays.push(+rate.toFixed(3)); return orig(rate,gain,dest,delay); };
      AudioSys.ensure();
      await AudioSys.load();
      log.bgmDur=AudioSys.buffers.bgm?+AudioSys.buffers.bgm.duration.toFixed(1):null;
      log.sfxDur=AudioSys.buffers.sfx?+AudioSys.buffers.sfx.duration.toFixed(3):null;

      dbgSecretStart(10);
      await new Promise(r=>setTimeout(r,400));
      log.mode=AudioSys.mode;
      log.node=!!AudioSys.bgmNode;
      log.loop=AudioSys.bgmNode?AudioSys.bgmNode.loop:null;
      log.ctx=AudioSys.ctx?AudioSys.ctx.state:null;
      log.time=AudioSys.bgmNode?+AudioSys.bgmNode.context.currentTime.toFixed(2):null;

      plays.length=0;
      secretApplyPause(true);
      await new Promise(r=>setTimeout(r,120));
      log.pausePlays=plays.slice();
      plays.length=0;
      secretResume();
      await new Promise(r=>setTimeout(r,120));
      log.resumePlays=plays.slice();

      settings.bgmPitch=3; AudioSys.applyPitch();
      log.rate3=AudioSys.bgmNode?+AudioSys.bgmNode.playbackRate.value.toFixed(3):null;
      settings.bgmPitch=-2; AudioSys.applyPitch();
      log.rateM2=AudioSys.bgmNode?+AudioSys.bgmNode.playbackRate.value.toFixed(3):null;
      settings.bgmPitch=0; AudioSys.applyPitch();

      plays.length=0; settings.sfxPitch=10; AudioSys.sfx('star');
      log.sfxAt10=plays.slice();
      plays.length=0; settings.sfxPitch=0; AudioSys.sfx('star');
      log.sfxAt0=plays.slice();
      plays.length=0; settings.sfxPitch=10; AudioSys.sfx('bomb');
      log.bombPlays=plays.slice();
      settings.sfxPitch=10;

      AudioSys.music('');
      await new Promise(r=>setTimeout(r,100));
      log.stopped=!AudioSys.bgmNode;
    }catch(e){ log.err=String(e&&e.message||e); }
    const d=document.createElement('div'); d.id='probe'; d.textContent='BEH'+JSON.stringify(log);
    document.body.appendChild(d);
  },1000);
});
