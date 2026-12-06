(function(){
  var v7=loadV7();
  v7.sv=1; v7.petLevel=64; v7.coins=12345; v7.crystals=88;
  SKILL_DEFS.forEach(function(d){ v7.skills[d.id]={own:true,lv:12}; v7.cards[d.id]=7; });
  v7.uni=9;
  v7.skillOn=['spring','cluster','clone'];
  v7.gifts=[{st:'lock',t:0},{st:'unlock',t:Date.now()-3600*1000},{st:'ready',t:0}];
  v7.qa=17;
  saveV7(v7);
  secretShow('pet');
  petTab('gift');
  renderPet();
  return 'ok';
})()
