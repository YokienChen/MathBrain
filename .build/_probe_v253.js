window.addEventListener('load',function(){
  setTimeout(async function(){
    const out={};
    try{
      out.defaults=JSON.stringify(DEFAULT_SETTINGS);
      out.live={music:settings.music,sfx:settings.sfx,voice:settings.voice,font:settings.font,model:settings.model,bp:settings.bgmPitch,sp:settings.sfxPitch,dv:settings.dv};

      AudioSys.ensure();
      await AudioSys.load();
      out.sfxDur=AudioSys.buffers.sfx?+AudioSys.buffers.sfx.duration.toFixed(4):null;
      out.bgmDur=AudioSys.buffers.bgm?+AudioSys.buffers.bgm.duration.toFixed(1):null;

      out.musicGain=+AudioSys.musicGain.gain.value.toFixed(4);
      out.sfxGain=+AudioSys.sfxGain.gain.value.toFixed(4);
      out.voiceGain=+AudioSys.voiceGain.gain.value.toFixed(4);
      out.trim=Math.pow(10,-7/20);
      out.dbDrop=+(20*Math.log10(AudioSys.sfxGain.gain.value/(0.30*0.85))).toFixed(2);

      out.rates={};
      [10,5,0,-5,-10].forEach(v=>{ settings.sfxPitch=v; out.rates[v]=+AudioSys.sfxRate(0).toFixed(4); });
      settings.sfxPitch=0;
      out.eventRates={star:+AudioSys.sfxRate(0).toFixed(3),knife:+AudioSys.sfxRate(-3).toFixed(3),wrong:+AudioSys.sfxRate(-2).toFixed(3),click:+AudioSys.sfxRate(2).toFixed(3)};

      const plays=[];
      const ob=AudioSys.sample.bind(AudioSys);
      AudioSys.sample=function(rate,gain,dest,delay){ const n=ob(rate,gain,dest,delay); plays.push([+rate.toFixed(3),+(n?n.buffer.duration:0).toFixed(3)]); return n; };
      AudioSys.sfx('star'); AudioSys.sfx('bomb'); AudioSys.sfx('click'); AudioSys.voice('cat');
      out.plays=plays;

      // 面板 DOM：说明行应已删除，音效音调显示 0
      const box=document.getElementById('settingsModal');
      const groups=document.querySelectorAll('.set-group');
      out.hasHelper=groups[1]?groups[1].querySelectorAll(':scope > div[style]').length:null;
      document.getElementById('settingsBtn').click();
      out.openModal=document.getElementById('settingsModal').style.display;
      out.sfxPitchVal=document.getElementById('setSfxPitchVal').textContent;
      out.musicPitchVal=document.getElementById('setMusicPitchVal').textContent;
      out.musicVolVal=document.getElementById('setMusicVolVal').textContent;
      out.sfxVolVal=document.getElementById('setSfxVolVal').textContent;
      out.voiceVolVal=document.getElementById('setVoiceVolVal').textContent;
      out.sfxPitchInput=document.getElementById('setSfxPitch').value;

      // 迁移：模拟 v2.5.2 老存档（音量旧值 + sfxPitch 10 + 改过的字号/模型/暂停）
      localStorage.setItem('mathbrain_settings_v1',JSON.stringify({pauseNow:true,music:35,sfx:70,voice:60,font:150,model:120,bgmPitch:-2,sfxPitch:10}));
      const m=loadSettings();
      out.migrated={music:m.music,sfx:m.sfx,voice:m.voice,bp:m.bgmPitch,sp:m.sfxPitch,dv:m.dv,font:m.font,model:m.model,pauseNow:m.pauseNow};
      // 再来一次：不应重复迁移（dv 已是 3）
      localStorage.setItem('mathbrain_settings_v1',JSON.stringify({music:55,sfx:55,voice:55,bgmPitch:4,sfxPitch:-4,dv:3,font:100,model:100}));
      const m2=loadSettings();
      out.second={music:m2.music,sfx:m2.sfx,sp:m2.sfxPitch,dv:m2.dv};
    }catch(e){ out.err=String(e&&e.stack||e); }
    const d=document.createElement('div'); d.id='probe'; d.textContent='V253'+JSON.stringify(out);
    document.body.appendChild(d);
  },1200);
});
