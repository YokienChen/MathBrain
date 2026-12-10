(function(){
  var o={};
  o.fromStartRun=fromStartRun;
  o.currentDifficulty=currentDifficulty;
  o.currentMode=currentMode;
  o.startStage=startStage;
  o.cfg=difficultyCfg();
  o.w800=warmupStage(800);
  o.w801=warmupStage(801);
  o.w820=warmupStage(820);
  o.cfd10=contentFromDisplay(10);
  o.cfd800=contentFromDisplay(800);
  return JSON.stringify(o);
})()
