(function(){
  var v7=loadV7(); v7.sv=1; v7.petLevel=40;
  v7.skills.spring={own:true,lv:30}; v7.skills.clone={own:true,lv:20}; v7.skills.autumn={own:true,lv:10};
  v7.skillOn=['spring','clone','autumn']; saveV7(v7);
  ultStart(false);
  ultUseClone(false);
  ultState.hp=ultState.maxLife*0.62;
  ultRender();
  return 'ok';
})()
