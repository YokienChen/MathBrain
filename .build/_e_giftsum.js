(async function(){
  var v7=loadV7();
  v7.sv=1; v7.petLevel=64; v7.gifts=[{st:'ready',t:0}]; v7.qa=0;
  saveV7(v7);
  openGiftBox(0);
  var stage=document.querySelector('.go-stage');
  stage.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  await new Promise(function(r){setTimeout(r,760);});
  for(var i=0;i<9;i++){ stage.dispatchEvent(new MouseEvent('click',{bubbles:true})); await new Promise(function(r){setTimeout(r,60);}); }
  return 'ok';
})()
