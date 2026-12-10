(async function(){
  var out={};
  try{
    var res=dbgSelfTest();
    var fails=(res.detail||[]).filter(function(x){return x.indexOf('FAIL')===0;});
    out.selftest={pass:res.pass,fail:res.fail,fails:fails};
  }catch(e){ out.stErr=String(e); }
  try{
    /* 复现用户场景：暂停快照1000 → 暂停中挨刀-640 → 当前360 → 继续应扣到110（旧版会+390变成750） */
    var s=secretState;
    s.active=true; s.paused=false; s.playerHP=1000;
    settings.pauseNow=true;
    secretPause(true);                    // 立即暂停：快照 pauseLifeBefore=1000
    s.playerHP=360;                       // 暂停瞬间飞刀命中 -640
    var hp0=s.playerHP;
    secretResume();                       // 继续游戏
    out.pauseBug={before:hp0,after:s.playerHP,delta:s.playerHP-hp0,ok:s.playerHP===110};
  }catch(e){ out.bugErr=String(e); }
  try{
    /* 速度系数边界已在自检覆盖；这里补验 checkAnswer 引用路径存在 */
    out.speedCoef={c20:speedCoef(20),c25:speedCoef(25),c100:speedCoef(100)};
  }catch(e){ out.coefErr=String(e); }
  return JSON.stringify(out);
})()
