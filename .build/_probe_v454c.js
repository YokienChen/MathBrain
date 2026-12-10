(async function(){
  var out={};
  try{
    var s={active:true,paused:false,playerHP:1000,enemyHP:500,enemyMax:1000,score:0,maxHP:1000,
           pauseArmed:false,pauseImmediate:false,pauseLifeBefore:0,steadfastTimer:null};
    secretState=s;
    settings.pauseNow=true;
    secretPause(true);                    // 立即暂停：快照 pauseLifeBefore=1000
    s.playerHP=360;                       // 暂停瞬间飞刀命中 -640
    var hp0=s.playerHP;
    secretResume();                       // 继续游戏
    out.pauseBug={before:hp0,after:s.playerHP,delta:s.playerHP-hp0,ok:s.playerHP===110};
    if(secretTick){ clearInterval(secretTick); secretTick=null; }
    s.active=false; s.paused=false;
    secretState=null;
  }catch(e){ out.bugErr=String(e); }
  return JSON.stringify(out);
})()
