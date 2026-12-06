(function(){
  var v7=loadV7(); v7.sv=1; v7.petLevel=40;
  v7.skills.spring={own:true,lv:30}; v7.skills.steadfast={own:true,lv:30}; v7.skills.shield={own:true,lv:30};
  v7.skillOn=['spring','steadfast','shield']; saveV7(v7);
  secretStartLevel(61);
  return 'ok';
})()
