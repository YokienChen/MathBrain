  // ===== v4.6.4 平衡性 + 键盘/音效/水柱/特效层级 =====
  t('v4.6.4 版本号',GAME_VERSION==='4.6.4');
  t('v4.6.4 计分新档位：10-15s 渐减 + 各档边界',(function(){
    var r=Trial.ratioOf;
    return r(0)===1.01 && r(9.9)===1.01 && r(10)===1.01 && r(14.95)===1.0001 && r(14.99)===1
      && r(15)===0.9 && r(17.9)===0.9 && r(18)===0.8 && r(20.9)===0.8
      && r(21)===0.7 && r(23.9)===0.7 && r(24)===0.6 && r(26.9)===0.6
      && r(27)===0.5 && r(31.9)===0.5 && r(32)===0.4 && r(39.9)===0.4 && r(40)===0.3;
  })());
  t('v4.6.4 冲击满分文案已全部移除',(function(){
    var row=document.querySelector('#trialGameScreen .trial-score-row span');
    var sub=document.querySelector('.trial-subtitle');
    var entry=document.getElementById('modeTrial');
    return !!row && !!sub && !!entry
      && row.textContent.indexOf('满分')<0
      && sub.textContent.indexOf('101')<0
      && entry.textContent.indexOf('1,010,000')<0;
  })());
  t('v4.6.4 键盘改为其它模式通用样式 + BGM 启停',(function(){
    Trial.open(); Trial.start(0,0);
    var kb=document.getElementById('trialKb');
    var okKb=kb.className.indexOf('keyboard')>=0 && kb.className.indexOf('keyboard-sys')>=0
      && !!kb.querySelector('.key-submit') && !!kb.querySelector('.key-del')
      && !kb.querySelector('.t6-key');
    var okBgmOn=(typeof AudioSys!=='undefined'&&AudioSys.mode==='trial');
    document.getElementById('trialHomeBtn').click();
    var okBgmOff=(typeof AudioSys!=='undefined'&&AudioSys.mode==='');
    /* 自检块可能先于其它 UI 断言执行：结束时恢复回主菜单，避免污染后续断言 */
    var backBtn=document.getElementById('trialBackBtn');
    if(backBtn) backBtn.click();
    var st=document.getElementById('startScreen');
    if(st.style.display!=='flex'){ st.style.display='flex'; }
    return okKb && okBgmOn && okBgmOff;
  })());
  t('v4.6.4 特效层级高于高光卡片弹层 + 水珠抛物线弹道',(function(){
    var cssText='';
    document.querySelectorAll('style').forEach(function(s){ cssText+=s.textContent; });
    var m=cssText.match(/\.t6-fx\{[^}]*\}/);
    var okFx=!!m && m[0].indexOf('z-index:2300')>=0;
    var okWater=cssText.indexOf('calc(var(--dx)*.35')>=0 && cssText.indexOf('var(--arc')>=0
      && cssText.indexOf('translate(calc(var(--dx)*.3)')<0;
    var okJet=cssText.indexOf('rotate(-14deg)')>=0;
    return okFx && okWater && okJet;
  })());
