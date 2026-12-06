(async function(){
  var v7=loadV7();
  v7.sv=1; v7.petLevel=64; v7.coins=5000; v7.crystals=10;
  SKILL_DEFS.forEach(function(d){ v7.skills[d.id]={own:true,lv:12}; v7.cards[d.id]=2; });
  v7.uni=3; v7.gifts=[{st:'ready',t:0}]; v7.qa=0;
  saveV7(v7);
  openGiftBox(0);
  var stage=document.querySelector('.go-stage');
  stage.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  await new Promise(function(r){setTimeout(r,900);});
  stage.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  await new Promise(function(r){setTimeout(r,400);});
  return 'ok';
})()
