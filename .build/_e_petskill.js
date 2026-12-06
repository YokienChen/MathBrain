(function(){
  var v7=loadV7();
  v7.sv=1; v7.petLevel=17; v7.coins=9000; v7.crystals=20;
  SKILL_DEFS.forEach(function(d){ v7.skills[d.id]={own:true,lv:8}; v7.cards[d.id]=3; });
  v7.skills.steadfast={own:true,lv:31};
  v7.uni=6;
  v7.skillOn=['spring','cluster'];
  v7.gifts=[];
  v7.qa=5;
  saveV7(v7);
  secretShow('pet');
  petTab('skill');
  renderPet();
  return 'ok';
})()
