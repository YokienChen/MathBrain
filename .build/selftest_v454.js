  // ===== v4.5.4 =====
  t('v4.5.4 速度系数：20秒内正常衰减', speedCoef(0)===5 && speedCoef(10)===3 && speedCoef(20)===1);
  t('v4.5.4 超过20秒一律按20秒计，不再扣分', speedCoef(25)===1 && speedCoef(60)===1 && speedCoef(300)===1 && speedCoef(NaN)===5);
  t('v4.5.4 旧超时公式已移除', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('5-el'+'apsed*0.2')<0 && main.indexOf('speedCoef(el'+'apsed)')>=0;
  })());
  t('v4.5.4 秘境暂停罚按当前血量扣250', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('s.playerHP-250')>=0 && main.indexOf('pauseLifeBe'+'fore-250')<0;
  })());
  t('v4.5.4 普通暂停罚按当前血量扣', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.indexOf('life-MAX_L'+'IFE*pct/100')>=0 && main.indexOf('pauseLifeBe'+'fore-MAX_LIFE')<0;
  })());
