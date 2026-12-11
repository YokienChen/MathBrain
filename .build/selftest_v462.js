  // ===== v4.6.2 排版/字体/剔除修复 =====
  t('v4.6.2 版本号',GAME_VERSION==='4.6.2');
  t('v4.6.2 题面用等宽字体', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("#trialProblemText{color:#f3f7ff;font-size:clamp(22px,6vw,34px);font-weight:700;letter-spacing:2px;text-align:center;line-height:1.5;font-family:'Courier New',monospace;}")>=0;
  })());
  t('v4.6.2 舞台浮层规则已移除（退出键不再被盖住）', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('#trialStage{position:'+'absolute;inset:0;}')<0;
  })());
  t('v4.6.2 入口卡与宠物卡间距一致', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('id="modeTrial" style="max-width:300px;margin:0 auto 18px;"')>=0;
  })());
  t('v4.6.2 手机端紧凑排版生效', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('@media (max-width:520px)')>=0 && src.indexOf('.t6-hero svg{width:88px;height:110px;}')>=0;
  })());
