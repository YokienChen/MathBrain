  // ===== v4.5.0 =====
  t('v4.5.0 猫咪可点击（pointer-events 修复）', (function(){
    var c=document.getElementById('catBuddy');
    return c && getComputedStyle(c).pointerEvents==='auto' && getComputedStyle(c).cursor==='pointer';
  })());
  t('v4.5.0 猫咪点击抖动监听仍在', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('pointer-events:auto')>=0 && src.indexOf("cat.classList.add('v430-cat-shake')")>=0;
  })());
  t('v4.5.0 简单模式金币：死在200=400', calcCoinsEarned(200,1,'easy')===400);
  t('v4.5.0 简单模式金币：死在500=700', calcCoinsEarned(500,1,'easy')===700);
  t('v4.5.0 简单模式金币：死在50=100', calcCoinsEarned(50,1,'easy')===100);
  t('v4.5.0 简单模式只算实际经过关卡', calcCoinsEarned(210,200,'easy')===162 && calcCoinsEarned(500,300,'easy')===351);   // v4.5.5：+起点前补算(封顶150)
  t('v4.5.0 普通模式金币：死在100=260', calcCoinsEarned(100,1,'normal')===260);
  t('v4.5.0 普通模式金币：死在60=180', calcCoinsEarned(60,1,'normal')===180);
  t('v4.5.0 普通模式只算实际经过关卡', calcCoinsEarned(100,70,'normal')===212);   // v4.5.5：+起点前补算(封顶150)
  t('v4.5.0 困难模式金币公式不变', calcCoinsEarned(40,1,'hard')===160 && calcCoinsEarned(40,30,'hard')===50);
  t('v4.5.0 礼盒加成封顶+400%', (function(){
    var v7=loadV7(); var old=v7.petLevel;
    v7.petLevel=300; saveV7(v7); var a=giftBonus();
    v7.petLevel=old; saveV7(v7);
    return a===400;
  })());
  t('v4.5.0 礼盒加成低等级不变', (function(){
    var v7=loadV7(); var old=v7.petLevel;
    v7.petLevel=20; saveV7(v7); var a=giftBonus();
    v7.petLevel=30; saveV7(v7); var b=giftBonus();
    v7.petLevel=old; saveV7(v7);
    return a===30 && b===60;
  })());
  t('v4.5.0 猫咪升级费100+15L', petPrice(1)===115 && petPrice(2)===130 && petPrice(10)===250 && petPrice(30)===550);
  t('v4.5.0 秘境钥匙线35关', claimSecretKey(34)===0 && SECRET_INIT_LEVEL===35);
  t('v4.5.0 秘境35-39补发幂等', (function(){
    var n1=(function(){ try{ return migrateSecretKeys35(); }catch(e){ return -1; } })();
    var n2=(function(){ try{ return migrateSecretKeys35(); }catch(e){ return -2; } })();
    return n2===0 && n1>=0;
  })());
  t('v4.5.0 段位钥匙补发一次性', (function(){
    var n1=(function(){ try{ return Ranked.__dev.backfillRankKeys(); }catch(e){ return -1; } })();
    var n2=(function(){ try{ return Ranked.__dev.backfillRankKeys(); }catch(e){ return -2; } })();
    return n2===0 && n1>=0;
  })());
  t('v4.5.0 段位达标提示含钥匙文案', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("'首次达到新段位'")>=0 && src.indexOf("钥匙 +'"+'+gotK')>=0;
  })());
  t('v4.5.0 1700杯起的小段位才给钥匙', (function(){
    // 大一(t4,s0)=idx16 应给钥匙，高三(t3,s2)=idx15 不给
    return Ranked.posOf(1700).t===4 && Ranked.posOf(1699).t===3;
  })());
