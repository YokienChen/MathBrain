const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');

const start=s.indexOf('/* ================= v2.0.0 赛季系统 ================= */');
const end=s.indexOf('// v1.2.0：心情值删除，衰减为空操作（保留调用点兼容）');
if(start<0||end<0||end<start) throw new Error('boundary');

const block=`/* ================= v3.0.0 礼物系统（每 30 题一个礼盒，槽位最多 3 个） ================= */
const GIFT_MAX=3;
const GIFT_UNLOCK_MS=12*60*60*1000;      // 解锁需要 12 小时
const GIFT_QA_STEP=30;                   // 每做 30 道题得一个礼盒
/* 宠物等级带来的额外物品加成（%）：1-10 级 0，11 级 3%，每级 +3% 到 30 级 60%，之后每级 +2% */
function giftBonus(){
  const L=loadV7().petLevel;
  if(L<=10) return 0;
  if(L<=30) return 3*(L-10);
  return 60+2*(L-30);
}
/* 稀有/史诗卡永远是三档，从少到多 4:2:1（57.14% / 28.57% / 14.29%） */
function giftPickTier(lo,hi){
  if(hi<=lo) return lo;
  const r=Math.random();
  if(r<4/7) return lo;
  if(r<6/7) return Math.min(hi,lo+1);
  return hi;
}
function giftItems(){
  const m=1+giftBonus()/100;
  const rares=SKILL_DEFS.filter(d=>d.rarity==='rare');
  const epics=SKILL_DEFS.filter(d=>d.rarity==='epic');
  const items=[];
  for(let i=0;i<8;i++){
    const r=Math.random()*100;
    if(r<40){                                   // 40%：金币 30-60
      const lo=Math.round(30*m), hi=Math.max(lo,Math.round(60*m));
      items.push({kind:'coin',id:'coin',n:getRandomInt(lo,hi)});
    }else if(r<70){                             // 30%：2-4 张随机稀有卡
      const hi=Math.max(1,Math.round(4*m)), lo=Math.max(1,hi-2);
      const d=rares[Math.floor(Math.random()*rares.length)];
      items.push({kind:'rare',id:d.id,n:giftPickTier(lo,hi)});
    }else if(r<90){                             // 20%：1-3 张随机史诗卡
      const hi=Math.max(1,Math.round(3*m)), lo=Math.max(1,hi-2);
      const d=epics[Math.floor(Math.random()*epics.length)];
      items.push({kind:'epic',id:d.id,n:giftPickTier(lo,hi)});
    }else{                                      // 10%：2 张万能卡
      items.push({kind:'uni',id:'uni',n:Math.max(1,Math.round(2*m))});
    }
  }
  return items;
}
function giftGrant(items){
  const v7=loadV7();
  (items||[]).forEach(it=>{
    if(!it) return;
    if(it.kind==='coin') v7.coins+=it.n;
    else if(it.kind==='uni') v7.uni=(v7.uni||0)+it.n;
    else v7.cards[it.id]=(v7.cards[it.id]||0)+it.n;
  });
  saveV7(v7);
}
function giftSlots(){ return loadV7().gifts||[]; }
function giftAddBox(){
  const v7=loadV7();
  if((v7.gifts||[]).length>=GIFT_MAX) return false;
  v7.gifts.push({st:'lock',t:0}); saveV7(v7);
  try{ renderGiftPane(); }catch(e){}
  return true;
}
function countQuestion(){
  const v7=loadV7();
  v7.qa=(v7.qa||0)+1;
  let got=false;
  if(v7.qa%GIFT_QA_STEP===0 && (v7.gifts||[]).length<GIFT_MAX){
    v7.gifts.push({st:'lock',t:0}); got=true;
  }
  saveV7(v7);
  if(got){ try{ giftToast(); }catch(e){} try{ renderGiftPane(); }catch(e){} }
}
function giftUnlockIndex(){
  const g=giftSlots();
  for(let i=0;i<g.length;i++) if(g[i].st==='unlock') return i;
  return -1;
}
function giftStartUnlock(i){
  const v7=loadV7(), g=v7.gifts[i];
  if(!g||g.st!=='lock') return {ok:false,msg:''};
  if(giftUnlockIndex()>=0) return {ok:false,msg:'同时只能解锁一个礼盒哦～'};
  g.st='unlock'; g.t=Date.now(); saveV7(v7);
  try{ renderPet(); }catch(e){}
  return {ok:true};
}
function giftRemainMs(g){ return Math.max(0,GIFT_UNLOCK_MS-(Date.now()-(Number(g&&g.t)||0))); }
function giftInstantCost(g){ return Math.max(1,Math.ceil(giftRemainMs(g)/60000)); }
function giftInstantUnlock(i){
  const v7=loadV7(), g=v7.gifts[i];
  if(!g||g.st!=='unlock') return {ok:false,msg:''};
  const cost=giftInstantCost(g);
  if(v7.coins<cost) return {ok:false,msg:'金币不够，还差 '+(cost-v7.coins)+' 🪙'};
  v7.coins-=cost; g.st='ready'; saveV7(v7);
  try{ renderPet(); renderCoins(); }catch(e){}
  return {ok:true,cost:cost};
}
/* 结算槽状态：到时间自动变成可打开 */
function giftTick(){
  const v7=loadV7(); let dirty=false;
  (v7.gifts||[]).forEach(g=>{
    if(g.st==='unlock'&&giftRemainMs(g)<=0){ g.st='ready'; dirty=true; }
  });
  if(dirty){ saveV7(v7); try{ renderPet(); }catch(e){} }
}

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
  if(v7.coins<cost.gold) return {ok:false,msg:'金币不够（需 '+cost.gold+' 🪙）'};
  if(v7.crystals<cost.crystal) return {ok:false,msg:'水晶不够（需 '+cost.crystal+' 💎）'};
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
`;

s=s.slice(0,start)+block+s.slice(end);
fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('gift+skill block replaced');
