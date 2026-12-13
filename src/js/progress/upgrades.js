/* ================= v3.0.0 技能解锁 / 升级 / 生效切换 ================= */
function skillUnlock(id){
  const d=SKILL_MAP[id];
  if(!d) return {ok:false,msg:''};
  const v7=loadV7(), e=v7.skills[id]||(v7.skills[id]={lv:1,own:false});
  if(e.own) return {ok:false,msg:'该技能已解锁'};
  const have=Math.floor(v7.cards[id]||0);
  if(have<SKILL_UNLOCK_CARDS) return {ok:false,msg:'还差 '+(SKILL_UNLOCK_CARDS-have)+' 张'+d.name+'卡（万能卡不能用于解锁）'};
  v7.cards[id]=have-SKILL_UNLOCK_CARDS;
  e.own=true; e.lv=Math.max(1,e.lv||1);
  saveV7(v7);
  try{ renderPet(); }catch(e2){}
  return {ok:true,msg:'解锁成功：'+d.name};
}
function skillUpgrade(id){
  const d=SKILL_MAP[id];
  if(!d) return {ok:false,msg:''};
  const v7=loadV7(), e=v7.skills[id];
  if(!e||!e.own) return {ok:false,msg:'请先集齐 '+SKILL_UNLOCK_CARDS+' 张卡解锁该技能'};
  const L=Math.max(1,e.lv||1);
  const cost=skillUpCost(L), need=skillCardCost(L);
  const mine=Math.floor(v7.cards[id]||0), uni=Math.floor(v7.uni||0);
  if(v7.coins<cost.gold) return {ok:false,msg:'金币不够（需 '+cost.gold+' '+ICO_COIN+'）'};
  if(v7.crystals<cost.crystal) return {ok:false,msg:'水晶不够（需 '+cost.crystal+' '+ICO_CRYSTAL+'）'};
  if(mine+uni<need) return {ok:false,msg:'卡牌不够（需 '+need+' 张，可用万能卡补）'};
  const useMine=Math.min(mine,need), useUni=need-useMine;
  v7.coins-=cost.gold;
  v7.crystals-=cost.crystal;
  v7.cards[id]=mine-useMine;
  v7.uni=uni-useUni;
  e.lv=L+1;
  saveV7(v7);
  try{ renderPet(); renderCoins(); }catch(e2){}
  return {ok:true,msg:d.name+' 升到 '+e.lv+' 级！'};
}
function skillToggle(id){
  const v7=loadV7();
  if(!skOwned(id)) return {ok:false,msg:'该技能尚未解锁'};
  const on=(v7.skillOn||[]).slice();
  const i=on.indexOf(id);
  if(i>=0){ on.splice(i,1); }
  else{
    if(on.filter(x=>skOwned(x)).length>=skillSlots()) return {ok:false,msg:'最多同时生效 '+skillSlots()+' 个技能（猫咪 '+(loadV7().petLevel>=30?'30+':loadV7().petLevel>=15?'15-29':'1-14')+' 级）'};
    on.push(id);
  }
  v7.skillOn=on;
  saveV7(v7);
  try{ renderPet(); }catch(e){}
  return {ok:true};
}
// v1.2.0：心情值删除，衰减为空操作（保留调用点兼容）
function applyDailyDecay(v7,now){ return v7; }
// 金币结算：reached=达到关卡，start=本局起点
// v4.5.0 平衡性调整：简单/普通改为「按绝对关卡逐关计价」，只统计本局实际经过的关卡
//（起点关 → 达到关），防止高起点玩家原地刷差价：
//   简单：0-200 关每关 2 金币（死在 200=400），200 关以上每关 1 金币（死在 500=700）；
//   普通：前 60 关每关 3 金币、之后每关 2 金币（死在 100=260）。
// 困难维持 v8.0 公式：未打满20关打折扣 n=(played/20)^2，基数取 max(reached, start+20)，×4
function calcCoinsEarned(reached,start,difficulty){
  if(difficulty==='easy'||difficulty==='normal'){
    let c=0;
    const lo=Math.max(1,start);
    const hi=Math.max(lo,reached);
    for(let L=lo;L<=hi;L++) c+=(difficulty==='easy')?(L<=200?2:1):(L<=60?3:2);
    /* v4.5.5：起点之前的关卡不再一分不得——按同价补算但封顶 150，
    拯救高起点玩家又防刷（低起点玩家 prev=0 完全不受影响） */
    let prev=0;
    for(let L=1;L<lo;L++) prev+=(difficulty==='easy')?(L<=200?2:1):(L<=60?3:2);
    c+=Math.min(150,prev);
    return c;
  }
  const played=Math.max(0,reached-start);
  const base=Math.max(reached,start+20);
  const n=played>=20?1:Math.pow(played/20,2);
  const rate=(DIFF_CFG[difficulty]||DIFF_CFG.hard).coinRate;   // v2.2.0：困难1 / 普通0.5 / 简单0.15
  return Math.round(base*n*4*rate);
}
function addCoins(amount,now){
  const v7=applyDailyDecay(loadV7(),now);
  v7.coins+=amount;
  saveV7(v7);
  return v7;
}
/* v2.0.0 终极挑战结算：金币=普通模式÷3；水晶按关卡分档（v4.5.1 上调：0-200→1，之后逐档递增，370 关后每 30 关 +1；弃权/杀后台<150关不给） */
function ultCoinReward(stage){
  const k=Math.max(1,Math.floor(Number(stage)||1));
  return Math.round(calcCoinsEarned(k,1)/3);
}
function ultCrystalReward(stage,abandon){
  const k=Math.max(0,Math.floor(Number(stage)||0));
  if(abandon&&k<150) return 0;
  /* v4.5.1：水晶奖励大幅上调（旧公式 floor(k/150) 太抠）：
     0-200 → 1；201-250 → 2；251-280 → 3；281-310 → 4；
     311-340 → 5；341-370 → 6；370 关以上每多 30 关 +1 */
  if(k<=200) return 1;
  if(k<=250) return 2;
  if(k<=280) return 3;
  if(k<=310) return 4;
  if(k<=340) return 5;
  if(k<=370) return 6;
  return 6+Math.floor((k-370)/30);
}
function ultGrantRewards(stage,abandon){
  const coins=ultCoinReward(stage),crystals=ultCrystalReward(stage,abandon);
  if(coins>0) addCoins(coins);
  if(crystals>0){ const v7=loadV7(); v7.crystals+=crystals; saveV7(v7); }
  return {coins:coins,crystals:crystals};
}
// v8.0：8.0 版本后首次通关秘境关卡发钥匙（每关仅一次）；v4.5.0 起钥匙线从第 40 关提前到第 35 关
// 独立于历史通关记录：以 keyClaimed 数组为准，旧玩家此前通关的关卡仍可领取
function claimSecretKey(level,now){
  if(!Number.isInteger(level)||level<35) return 0;   // v4.5.0：钥匙线 40 → 35
  const v7=applyDailyDecay(loadV7(),now);
  if(v7.keyClaimed.indexOf(level)>=0) return 0;
  v7.keyClaimed.push(level);
  v7.keys+=1;
  saveV7(v7);
  return 1;
}
// v4.5.0 补发：老玩家已通关 35-39 关的，每关补发 1 把钥匙（以 keyClaimed 幂等，开机执行一次）
function migrateSecretKeys35(){
  let saves={};
  try{ saves=loadSecretSaves()||{}; }catch(e){ saves={}; }
  let got=0;
  for(let k=35;k<=39;k++){
    const rec=saves[k];
    if(rec&&rec.stars>0){
      const v7=loadV7();
      if(v7.keyClaimed.indexOf(k)<0){
        v7.keyClaimed.push(k);
        v7.keys+=1;
        saveV7(v7);
        got++;
      }
    }
  }
  if(got>0){ try{ setTimeout(function(){ showMilestone('钥匙补发 · 钥匙 +'+got); },900); }catch(e){} }
  return got;
}
// v1.2.0 技能改为按宠物等级：
// 减伤：12级起每秒-0.3，往上每2级多-0.3，最多3.0
function moodBurnReduction(level){
  if(level<12) return 0;
  return Math.min(3, Math.round((0.3+Math.floor((level-12)/2)*0.3)*10)/10);
}
// 不屈意志 20 级解锁、硬核护盾 30 级解锁
function hasSteadfast(level){ return level>=20; }   // 不屈意志：生命归零时5秒不死
function hasHardShield(level){ return level>=30; }  // 硬核护盾：每局首次挨刀免伤

