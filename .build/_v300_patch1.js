const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const core=fs.readFileSync('.build/_v300_core.js','utf8');

function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS: '+label);
  s=s.replace(a,b);
  console.log('ok',label);
}

// 1) 技能核心插到 V7 存档之前
const v7Head='/* ================= v1.2.0 金币与宠物系统（心情值已删除，只保留等级） ================= */';
rep(v7Head, core+'\n'+v7Head, '插入技能核心');

// 2) defaultV7
rep(
"function defaultV7(){ return {coins:0,keys:0,crystals:0,keyClaimed:[],petLevel:1,lvMigrated:true,lastDecay:0}; }",
`function defaultV7(){
  return {coins:0,keys:0,crystals:0,keyClaimed:[],petLevel:1,lvMigrated:true,lastDecay:0,
          skills:{},cards:{},uni:0,skillOn:[],gifts:[],qa:0,sv:1};
}`,'defaultV7');

// 3) loadV7 全部替换（含旧赛季等级迁移）
const start=s.indexOf('function loadV7(){');
const end=s.indexOf('function saveV7(o){');
if(start<0||end<0||end<start) throw new Error('loadV7 boundary');
const newLoad=`function readOldSeasonLevels(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory('mathbrain_season_v1');
    if(!raw) raw=localStorage.getItem('mathbrain_season_v1');
    const o=raw?JSON.parse(raw):null;
    return (o&&o.levels&&typeof o.levels==='object')?o.levels:null;
  }catch(e){ return null; }
}
function loadV7(){
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(V7_KEY);
    if(!raw) raw=localStorage.getItem(V7_KEY);
    const o=raw?JSON.parse(raw):null;
    if(!o||typeof o!=='object'||Array.isArray(o)) return defaultV7();
    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=40):[];
    const migrated=o.lvMigrated===true;
    const out={
      coins:Math.max(0,Math.floor(Number(o.coins)||0)),
      keys:Math.max(0,Math.floor(Number(o.keys)||0)),
      crystals:Math.max(0,Math.floor(Number(o.crystals)||0)),
      keyClaimed:claimed,
      petLevel:migrated?Math.max(1,Math.floor(Number(o.petLevel)||1)):inheritLevel(o.petLevel),
      lvMigrated:true,
      lastDecay:Number(o.lastDecay)||0
    };
    // ---- v3.0.0：技能 / 卡牌 / 生效列表 / 礼物 / 累计题数 ----
    const sk={},cd={};
    SKILL_DEFS.forEach(d=>{
      const r=(o.skills&&o.skills[d.id])||null;
      sk[d.id]={own:!!(r&&r.own),lv:Math.max(1,Math.floor(Number(r&&r.lv)||1))};
      cd[d.id]=Math.max(0,Math.floor(Number(o.cards&&o.cards[d.id])||0));
    });
    const isV3=Number(o.sv)===1;
    if(!isV3){
      // 旧赛季等级继承为永久等级；宠物 20/30 级的老玩家直接保留原本的秘境被动
      const old=readOldSeasonLevels()||{};
      ['spring','summer','autumn','winter'].forEach(id=>{
        if(old[id]&&!sk[id].own){ sk[id].own=true; sk[id].lv=Math.max(1,Math.floor(Number(old[id])||1)); }
      });
      if(out.petLevel>=20&&!sk.steadfast.own){ sk.steadfast.own=true; sk.steadfast.lv=Math.max(1,sk.steadfast.lv); }
      if(out.petLevel>=30&&!sk.shield.own){ sk.shield.own=true; sk.shield.lv=Math.max(1,sk.shield.lv); }
    }
    out.skills=sk;
    out.cards=cd;
    out.uni=Math.max(0,Math.floor(Number(o.uni)||0));
    out.skillOn=Array.isArray(o.skillOn)?o.skillOn.filter((id,i,arr)=>!!SKILL_MAP[id]&&arr.indexOf(id)===i):[];
    out.gifts=Array.isArray(o.gifts)?o.gifts.slice(0,3).map(g=>{
      const st=(g&&['lock','unlock','ready'].indexOf(g.st)>=0)?g.st:'lock';
      return {st:st,t:Math.max(0,Number(g&&g.t)||0)};
    }):[];
    out.qa=Math.max(0,Math.floor(Number(o.qa)||0));
    out.sv=1;
    if(!migrated||!isV3) saveV7(out);   // 迁移一次即持久化
    return out;
  }catch(e){return defaultV7();}
}
`;
s=s.slice(0,start)+newLoad+s.slice(end);
console.log('ok loadV7');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('written');
