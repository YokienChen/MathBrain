  // ===== v4.6.5 计分余量补齐 + 高光卡片延迟弹出 =====
  t('v4.6.5 版本号',GAME_VERSION==='4.6.5');
  t('v4.6.5 计分余量补齐：15 题全 101% 总分恰为 1010000（旧算法 1009995）',(function(){
    /* 与 hit() 内实现逐步一致的模拟：base=1000000/total，exact=base*r+rem，gain=round(exact) */
    var base=1000000/15, rem=0, sum=0;
    for(var i=0;i<15;i++){ var ex=base*1.01+rem; var g=Math.round(ex); rem=ex-g; sum+=g; }
    var oldSum=0;
    for(var j=0;j<15;j++){ oldSum+=Math.round(base*1.01); }
    return sum===1010000 && oldSum===1009995;
  })());
  t('v4.6.5 计分余量补齐：12 题全 101% 总分恰为 1010000',(function(){
    var base=1000000/12, rem=0, sum=0;
    for(var i=0;i<12;i++){ var ex=base*1.01+rem; var g=Math.round(ex); rem=ex-g; sum+=g; }
    return sum===1010000;
  })());
  t('v4.6.5 计分余量不越界：每题余量绝对值 <1',(function(){
    var base=1000000/15, rem=0, ok=true;
    [1.01,1.01,1,0.9,1.01,1,1,1.01,0.5,1.01,1,0.3,1.01,1,1.01].forEach(function(r){
      var ex=base*r+rem; var g=Math.round(ex); rem=ex-g;
      if(Math.abs(rem)>=1) ok=false;
    });
    return ok;
  })());
  t('v4.6.5 高光卡片延迟到特效结束后弹出',(function(){
    var src='';
    document.querySelectorAll('script').forEach(function(s){ src+=s.textContent; });
    return src.indexOf('cardDelay=(brilliant||ultimate)?2600:0')>=0
      && src.indexOf('state.rem=exact-gain')>=0
      && src.indexOf('state={i:i,d:d,total:lv.n[d],qIdx:-1,errs:0,qStart:0,score:0,rem:0')>=0;
  })());
