  // ===== v4.5.1 =====
  t('v4.5.1 水晶0-200关=1', ultCrystalReward(1,false)===1 && ultCrystalReward(150,false)===1 && ultCrystalReward(200,false)===1);
  t('v4.5.1 水晶201-250=2', ultCrystalReward(201,false)===2 && ultCrystalReward(250,false)===2);
  t('v4.5.1 水晶251-280=3', ultCrystalReward(251,false)===3 && ultCrystalReward(280,false)===3);
  t('v4.5.1 水晶281-310=4', ultCrystalReward(281,false)===4 && ultCrystalReward(310,false)===4);
  t('v4.5.1 水晶311-340=5', ultCrystalReward(311,false)===5 && ultCrystalReward(340,false)===5);
  t('v4.5.1 水晶341-370=6', ultCrystalReward(341,false)===6 && ultCrystalReward(370,false)===6);
  t('v4.5.1 水晶370关后每30关+1', ultCrystalReward(371,false)===6 && ultCrystalReward(399,false)===6 && ultCrystalReward(400,false)===7 && ultCrystalReward(430,false)===8 && ultCrystalReward(500,false)===10);
  t('v4.5.1 弃权150关以下无水晶', ultCrystalReward(149,true)===0 && ultCrystalReward(150,true)===1);
  t('v4.5.1 弃权高关卡照常给水晶', ultCrystalReward(210,true)===2 && ultCrystalReward(300,true)===4);
  t('v4.5.1 水晶恒为正整数', (function(){ for(var k=1;k<=600;k+=37){ var c=ultCrystalReward(k,false); if(!(c>=1&&c===Math.floor(c))) return false; } return true; })());
