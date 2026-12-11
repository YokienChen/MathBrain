  // ===== v4.5.5 =====
  t('v4.5.5 起版本断言由后续版本接管', GAME_VERSION>='4.5.5');
  t('v4.5.5 低起点玩家金币不变（prev=0）', calcCoinsEarned(200,1,'easy')===400 && calcCoinsEarned(500,1,'easy')===700 && calcCoinsEarned(50,1,'easy')===100 && calcCoinsEarned(100,1,'normal')===260 && calcCoinsEarned(60,1,'normal')===180);
  t('v4.5.5 高起点补算前面关卡但封顶150（简单）', calcCoinsEarned(210,200,'easy')===162 && calcCoinsEarned(500,300,'easy')===351);
  t('v4.5.5 高起点补算前面关卡但封顶150（普通）', calcCoinsEarned(100,70,'normal')===212);
  t('v4.5.5 低中起点补算不足150全给', calcCoinsEarned(10,5,'easy')===20 && calcCoinsEarned(20,5,'normal')===60);
  t('v4.5.5 困难模式金币公式不受影响', calcCoinsEarned(40,1,'hard')===160 && calcCoinsEarned(40,30,'hard')===50);
  t('v4.5.5 热身期跳过缓冲带（两个分支均已生效）', (function(){
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.split('(ws===currentStage)?bandBufferStage').length-1===2;
  })());
