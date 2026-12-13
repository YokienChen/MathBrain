/* ================= v1.2.0 金币与宠物系统（心情值已删除，只保留等级） ================= */
const V7_KEY='mathbrain_v7_v1';   // 沿用存档 key，向后兼容旧档（升级时自动迁移等级）
// 新等级体系：等级无上限；从等级 L 升到 L+1 花金币 100+15L（v4.5.0，原 100+20L 太吃金币），L>=30 且 L 为 5 的倍数时另需 1 钥匙
function petPrice(level){ return 100+15*level; }   // v4.5.0：1→2 花 115，之后每级 +15
function petKeyPrice(level){ return (level>=30&&level%5===0)?1:0; }
function petCfgFor(level){ const L=Math.max(1,Math.floor(Number(level)||1)); return {price:petPrice(L),keyPrice:petKeyPrice(L)}; }
function petCfg(){ return petCfgFor(loadV7().petLevel); }
// 旧等级 → 新等级继承：1-10 按表；>=11 用 30+(旧-10)*5（旧12→新40，旧68→新320）
const PET_INHERIT=[1,3,5,7,10,13,16,19,24,30];
function inheritLevel(oldLv){
  const L=Math.max(1,Math.floor(Number(oldLv)||1));
  if(L<=10) return PET_INHERIT[L-1];
  return 30+(L-10)*5;
}
function defaultV7(){
  return {coins:0,keys:0,crystals:0,keyClaimed:[],petLevel:1,lvMigrated:true,lastDecay:0,
          skills:{},cards:{},uni:0,skillOn:[],gifts:[],qa:0,sv:1};
}
function readOldSeasonLevels(){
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
    const claimed=Array.isArray(o.keyClaimed)?o.keyClaimed.filter(x=>Number.isInteger(x)&&x>=35):[];   // v4.5.0：35 起（同步钥匙线，勿回退到 40）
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
    /* v4.6.0：神仙试炼最高分与首次完成标记 */
    const t6src=(o.trial&&typeof o.trial==='object')?o.trial:{};
    out.trial={
      best:(t6src.best&&typeof t6src.best==='object')?(()=>{ const b={}; Object.keys(t6src.best).forEach(k=>{ const n=Math.max(0,Math.floor(Number(t6src.best[k])||0)); if(n>0) b[k]=n; }); return b; })():{},
      done:(t6src.done&&typeof t6src.done==='object')?(()=>{ const d2={}; Object.keys(t6src.done).forEach(k=>{ if(t6src.done[k]) d2[k]=true; }); return d2; })():{}
    };
    out.sv=1;
    if(!migrated||!isV3) saveV7(out);   // 迁移一次即持久化
    return out;
  }catch(e){return defaultV7();}
}
function saveV7(o){
  const s=JSON.stringify(o);
  try{ if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(V7_KEY,s); }catch(e){}
  try{ localStorage.setItem(V7_KEY,s); }catch(e){}
}
// 上次凌晨3点的时间戳（终极挑战每日刷新用；北京时间=本地时间）
function last3am(now){
  const n=(now instanceof Date)?now.getTime():Number(now)||Date.now();
  const d=new Date(n);
  d.setHours(3,0,0,0);
  if(n<d.getTime()) d.setDate(d.getDate()-1);
  return d.getTime();
}

