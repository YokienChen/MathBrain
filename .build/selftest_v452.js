  // ===== v4.5.2 =====
  t('v4.5.2 前20秒灼烧不放大', ultBurnTimeMult(0)===1 && ultBurnTimeMult(10)===1 && ultBurnTimeMult(20)===1);
  t('v4.5.2 21-30秒灼烧×1.5', ultBurnTimeMult(20.1)===1.5 && ultBurnTimeMult(25)===1.5 && ultBurnTimeMult(30)===1.5);
  t('v4.5.2 31-40秒灼烧×2.25', ultBurnTimeMult(30.1)===2.25 && ultBurnTimeMult(40)===2.25);
  t('v4.5.2 41-50秒灼烧×3.375', ultBurnTimeMult(40.1)===3.375 && ultBurnTimeMult(50)===3.375);
  t('v4.5.2 之后每10秒再×1.5', ultBurnTimeMult(50.1)===5.0625 && ultBurnTimeMult(60)===5.0625 && ultBurnTimeMult(80)===11.390625);
  t('v4.5.2 题目切换后倍率重置', (function(){
    // ultNewProblem 每道题都重置 qStart=Date.now()，新题 qAge≈0 → 倍率 1
    var q=ultNewProblem(5);
    var age=(Date.now()-q.qStart)/1000;
    return ultBurnTimeMult(age)===1;
  })());
  t('v4.5.2 DPS 用基础伤害乘时间倍率', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('raw*mult-reduce')>=0 && src.indexOf('ultBurnTimeMult(qAge)')>=0;
  })());
  t('v4.5.2 答错扣血路径不受影响', (function(){
    // 时间倍率只在 ultBurnTimeMult 定义 + ultCurrentDps 调用两处出现，答错扣血路径不引用
    // 按版本锚点截掉自检脚本自身，避免把断言文本计入
    var src=document.documentElement.innerHTML;
    var main=src.slice(0,src.search(/t\('版本号 v4\.\d+\.\d+'/));
    return main.split('ultBurnTimeMult(').length-1===2;
  })());
