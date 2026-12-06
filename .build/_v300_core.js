/* ================= v3.0.0 技能核心（赛季废除，技能永久保留） =================
   8 个技能：6 稀有 + 2 史诗；等级永久保存，不再随赛季重置。
   生效槽位随猫咪等级：1-14 一个 / 15-29 两个 / 30+ 三个（猫咪自身的灼烧减免不占槽）。 */
const SKILL_RARITY={rare:{label:'稀有'},epic:{label:'史诗'}};
const SKILL_DEFS=[
  {id:'spring',name:'强身健体',icon:'🌸',rarity:'rare',modes:['secret','ult'],passive:true,
   desc:'勇士的血量上限提高，扛得更久。',
   detail:'秘境按 1000 点基础生命提升；终极挑战按基础生命提升。'},
  {id:'summer',name:'悉心保养',icon:'☀️',rarity:'rare',modes:['ult'],passive:true,
   desc:'猫咪把勇士照顾得很好，炽热烈焰每秒造成的伤害降低。',
   detail:'只作用于终极挑战，直接抵扣每秒掉血，最低到 0。'},
  {id:'autumn',name:'黄牌警告',icon:'🍂',rarity:'rare',modes:['ult'],passive:true,
   desc:'黄条按蓝条的固定比例积累，蓄满可获得一次锁血机会。',
   detail:'黄条蓄满得 1 次「本题锁血」：本题内无论答错多少次都不掉血。'},
  {id:'winter',name:'凛冽寒风',icon:'❄️',rarity:'rare',modes:['ult'],passive:true,
   desc:'蓝条积累更快，每次用冰熄灭火焰都会进一步压制敌方加成。',
   detail:'蓝条速度提升；每用一次冰，敌方加成按技能百分比下降。'},
  {id:'steadfast',name:'不屈意志',icon:'✨',rarity:'rare',modes:['secret'],passive:false,
   desc:'生命归零时强行撑住，短时间内不会倒下。',
   detail:'触发后血量保持 0、勇士与猫咪发光；期间答对可回血复活，答错或时间耗尽则失败。等级越高撑得越久。'},
  {id:'shield',name:'硬核护盾',icon:'🛡',rarity:'rare',modes:['secret'],passive:false,
   desc:'每局第一次挨飞刀时，护盾挡掉一部分伤害。',
   detail:'只挡第一刀，按百分比减伤；等级越高挡得越多，最高 100%。'},
  {id:'cluster',name:'集束炸弹',icon:'💥',rarity:'epic',modes:['secret'],passive:false,
   desc:'勇士升级了他的炸弹！现在不仅能轰炸妖怪，还会在轰炸之后造成持续伤害！',
   detail:'炸弹命中后，3 秒内每 0.1 秒造成一次弹片伤害，共 30 次；多颗炸弹的弹片伤害可以叠加。带此技能时关卡星级分数线会按实际所需炸弹数重新计算。'},
  {id:'clone',name:'克隆体',icon:'🪞',rarity:'epic',modes:['ult'],passive:false,
   desc:'每局一次的主动技能：召唤一个与勇士几乎一模一样的克隆体。',
   detail:'克隆体没有血量、不会受伤，只有寿命；场上本体与克隆体都倒下才结束。两者同时在场时蓝条积累翻倍（带黄牌时黄条也翻倍）。本体血量低于 30% 且尚未使用时自动触发。'}
];
const SKILL_MAP={};
SKILL_DEFS.forEach(d=>{ SKILL_MAP[d.id]=d; });
function clampInt(v,lo,hi,def){
  const n=Number(v);
  if(!Number.isFinite(n)) return def;
  return Math.max(lo,Math.min(hi,Math.round(n)));
}
/* ---------- 存档读取 ---------- */
function skEntry(id){
  const v7=loadV7();
  return (v7.skills&&v7.skills[id])||{lv:1,own:false};
}
function skLv(id){ return Math.max(1,Math.floor(Number(skEntry(id).lv)||1)); }
function skOwned(id){ return !!skEntry(id).own; }
function skCards(id){ const v7=loadV7(); return Math.max(0,Math.floor(Number(v7.cards&&v7.cards[id])||0)); }
function skUni(){ return Math.max(0,Math.floor(Number(loadV7().uni)||0)); }
function skillSlots(){ const L=loadV7().petLevel; return L>=30?3:(L>=15?2:1); }
function skModeOk(id,mode){ const d=SKILL_MAP[id]; return !!(d&&d.modes.indexOf(mode)>=0); }
/* 当前模式下真正生效的技能（已解锁 + 已勾选 + 适配该模式，最多 slots 个） */
function activeSkillIds(mode){
  const v7=loadV7(), out=[], cap=skillSlots();
  (v7.skillOn||[]).forEach(id=>{
    if(out.length>=cap) return;
    if(out.indexOf(id)>=0) return;
    if(!SKILL_MAP[id]||!skOwned(id)||!skModeOk(id,mode)) return;
    out.push(id);
  });
  return out;
}
function hasSkill(mode,id){ return activeSkillIds(mode).indexOf(id)>=0; }

/* ---------- 数值曲线 ---------- */
function springHpPct(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(L<=10) return 2+0.5*L;
  if(L<=30) return 7+0.15*(L-10);
  return 10+0.05*(L-30);
}
function summerReduce(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?0.25*L:7.5+0.03*(L-30);
}
function autumnRate(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(L<=10) return 6+0.2*L;
  if(L<=30) return 8+2.1*(L-10);
  return 50+0.25*(L-30);
}
function winterBlueRate(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?4+0.1*L:7+0.03*(L-30);
}
function winterIceReduce(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  return L<=30?0.30+0.06*L:2.1+0.004*(L-30);
}
/* 不屈意志：1 级 2.5 秒，每级 +0.4 到 30 级 14.1 秒；
   之后每级 +0.1，涨到 20 秒封顶后改为每级 +0.03 */
function steadfastDur(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(L<=30) return Math.round((2.5+0.4*(L-1))*10)/10;
  const d=14.1+0.1*(L-30);
  if(d<=20) return Math.round(d*10)/10;
  return Math.round((20+0.03*(L-89))*10)/10;
}
/* 硬核护盾：1-16 每级 +1.0（65→80）；17-30 每级 +0.6（→88.4）；
   31-40 每级 +0.4（→92.4）；之后每级 +0.1 直到 100 封顶 */
function shieldPct(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  let v;
  if(L<=16) v=65+1.0*(L-1);
  else if(L<=30) v=80+0.6*(L-16);
  else if(L<=40) v=88.4+0.4*(L-30);
  else v=92.4+0.1*(L-40);
  return Math.round(Math.min(100,v)*10)/10;
}
/* 集束炸弹：1-30 每级 +0.04（1.23→2.39）；之后每两级 +0.01 */
function clusterShard(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  let v;
  if(L<=30) v=1.23+0.04*(L-1);
  else v=2.39+0.01*Math.floor((L-30)/2);
  return Math.round(v*100)/100;
}
function clusterTotal(level){ return Math.round(clusterShard(level)*30*10)/10; }
/* 克隆体：1-30 每级 +5 秒（0:35→3:00）；31-90 每级 +1 秒（→4:00）；之后每两级 +1 秒 */
function cloneDur(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(L<=30) return 35+5*(L-1);
  if(L<=90) return 180+(L-30);
  return 240+Math.floor((L-90)/2);
}
function fmtClock(sec){
  const s=Math.max(0,Math.ceil(Number(sec)||0));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function fmtHMS(ms){
  const t=Math.max(0,Math.ceil(Number(ms)/1000));
  const h=Math.floor(t/3600), m=Math.floor((t%3600)/60), s=t%60;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function skillEffectText(id,level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(id==='spring') return '生命上限 +'+springHpPct(L).toFixed(1)+'%';
  if(id==='summer') return '每秒掉血 -'+summerReduce(L).toFixed(2);
  if(id==='autumn') return '黄条 = 蓝条的 '+autumnRate(L).toFixed(2)+'%，蓄满锁血 1 题';
  if(id==='winter') return '蓝条 +'+winterBlueRate(L).toFixed(2)+'%，每次冰再降敌方加成 '+winterIceReduce(L).toFixed(3)+'%';
  if(id==='steadfast') return '不死状态持续 '+steadfastDur(L).toFixed(1)+' 秒';
  if(id==='shield') return '首次挨刀免伤 '+shieldPct(L).toFixed(1)+'%';
  if(id==='cluster') return '弹片每 0.1 秒 '+clusterShard(L).toFixed(2)+' 点，3 秒共 '+clusterTotal(L).toFixed(1)+' 点';
  if(id==='clone') return '克隆体存活 '+fmtClock(cloneDur(L))+'（'+cloneDur(L)+' 秒）';
  return '';
}
function skillModeText(id){
  const d=SKILL_MAP[id]; if(!d) return '';
  return d.modes.map(m=>m==='secret'?'秘境挑战':'终极挑战').join(' · ');
}

/* ---------- 升级 / 解锁消耗 ---------- */
function skillUpCost(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  const gold=L<=5?20*L:(L<=10?30*L-50:50*L-250);
  const crystal=L>=20?Math.floor(L/20):0;
  return {gold:gold,crystal:crystal};
}
function skillCardCost(level){
  const L=Math.max(1,Math.floor(Number(level)||1));
  if(L<=6) return 1;
  if(L<=10) return 2;
  if(L<=13) return 3;
  if(L<=15) return 4;
  if(L===16) return 5;
  if(L===17) return 6;
  if(L===18) return 7;
  if(L===19) return 8;
  if(L<=29) return 10;
  if(L<=39) return 20;
  if(L<=49) return 30;
  if(L<=59) return 45;
  if(L<=69) return 60;
  if(L<=79) return 80;
  if(L<=89) return 100;
  if(L<=99) return 130;
  if(L<=109) return 180;
  if(L<=119) return 240;
  return 300;
}
const SKILL_UNLOCK_CARDS=5;
