const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS '+label);
  s=s.replace(a,b); console.log('ok',label);
}
function cut(from,to,repl,label){
  const a=s.indexOf(from), b=s.indexOf(to);
  if(a<0||b<0||b<a) throw new Error('CUT MISS '+label);
  s=s.slice(0,a)+repl+s.slice(b); console.log('ok',label);
}

/* 1) 删掉旧的赛季升级按钮绑定 */
rep(`const seasonUpgradeBtn=document.getElementById('seasonUpgradeBtn');
if(seasonUpgradeBtn) seasonUpgradeBtn.addEventListener('click',seasonUpgrade);
`,'','season btn bind');

/* 2) 初始化时不再调用 seasonLoad */
rep(`  saveV7(v7);
  seasonLoad();      // v2.0.0：赛季切换时重置全部技能等级
  renderCoins();`,
`  saveV7(v7);
  renderCoins();`,'init seasonLoad');

/* 3) 调试函数替换 */
cut('/* v2.2.6：赛季 / 等级 / 秘境 / 终极挑战 */','function dbgSetUltUnlimited(on){',
`/* v3.0.0：技能等级 / 解锁 / 礼盒（赛季已废除） */
function dbgSetSkills(o){
  o=o||{};
  const v7=loadV7();
  if(o.pet!==undefined&&o.pet!==null&&o.pet!==''){
    v7.petLevel=Math.max(1,Math.floor(Number(o.pet)||1));
  }
  SKILL_DEFS.forEach(d=>{
    const v=o[d.id];
    if(v===undefined||v===null||v==='') return;
    v7.skills[d.id]=v7.skills[d.id]||{lv:1,own:false};
    v7.skills[d.id].lv=Math.max(1,Math.floor(Number(v)||1));
    v7.skills[d.id].own=true;
  });
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  renderCoins();
  dbgLog('技能等级已改：猫 Lv.'+v7.petLevel+' · 全部技能 Lv.'+(o.spring||'-'));
  dbgRefresh();
  return {pet:v7.petLevel,skills:v7.skills};
}
function dbgUnlockAllSkills(){
  const v7=loadV7();
  SKILL_DEFS.forEach(d=>{
    v7.skills[d.id]=v7.skills[d.id]||{lv:1,own:false};
    v7.skills[d.id].own=true;
    if(!v7.skills[d.id].lv) v7.skills[d.id].lv=1;
  });
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  try{ if(typeof ultRenderBest==='function') ultRenderBest(); }catch(e){}
  dbgLog('已解锁全部技能');
  dbgRefresh();
  return {skills:v7.skills};
}
function dbgAddSkillCards(n){
  const v7=loadV7();
  const add=Math.max(0,Math.floor(Number(n)||0));
  SKILL_DEFS.forEach(d=>{ v7.cards[d.id]=Math.max(0,Math.floor(Number(v7.cards[d.id])||0))+add; });
  v7.uni=Math.max(0,Math.floor(Number(v7.uni)||0))+add;
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('每个技能卡 +'+add+' · 万能卡 +'+add);
  dbgRefresh();
  return {cards:v7.cards,uni:v7.uni};
}
function dbgGiftFill(){
  const v7=loadV7();
  v7.gifts=[{st:'lock',t:0},{st:'lock',t:0},{st:'lock',t:0}];
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('礼盒已一键满槽');
  dbgRefresh();
  return {gifts:3};
}
function dbgGiftClear(){
  const v7=loadV7();
  v7.gifts=[];
  saveV7(v7);
  try{ if(typeof renderPet==='function') renderPet(); }catch(e){}
  dbgLog('礼盒槽已清空');
  return {gifts:0};
}
`,'dbg skills');

/* 4) 绑定替换 */
rep(`  bind('dbgSeason','change',()=>dbgSetSeason(document.getElementById('dbgSeason').value));
  bind('dbgSetLevels','click',()=>dbgSetLevels({
    pet:document.getElementById('dbgPetLv').value,
    spring:document.getElementById('dbgLvSpring').value,
    summer:document.getElementById('dbgLvSummer').value,
    autumn:document.getElementById('dbgLvAutumn').value,
    winter:document.getElementById('dbgLvWinter').value
  }));`,
`  bind('dbgSkillAll','click',()=>{
    const o={pet:document.getElementById('dbgPetLv').value};
    const lv=document.getElementById('dbgSkillLv').value;
    SKILL_DEFS.forEach(d=>{ o[d.id]=lv; });
    dbgSetSkills(o);
  });
  bind('dbgSkillUnlockAll','click',dbgUnlockAllSkills);
  bind('dbgSkillCards','click',()=>dbgAddSkillCards(100));
  bind('dbgGiftFill','click',dbgGiftFill);
  bind('dbgGiftClear','click',dbgGiftClear);`,'dbg bind');

rep(`  setSeason:dbgSetSeason,setLevels:dbgSetLevels,ultUnlimited:dbgSetUltUnlimited,`,
`  setSkills:dbgSetSkills,unlockAllSkills:dbgUnlockAllSkills,addSkillCards:dbgAddSkillCards,
  giftFill:dbgGiftFill,giftClear:dbgGiftClear,ultUnlimited:dbgSetUltUnlimited,`,'dbg api');

/* 5) 调试台 HTML */
cut('    <div class="dbg-sec">\n      <h4>🗓 赛季 / 等级</h4>','    <div class="dbg-sec">\n      <h4>⚔️ 秘境 / 终极挑战</h4>',
`    <div class="dbg-sec">
      <h4>🎴 技能 / 等级</h4>
      <div class="dbg-grid">
        <div><label>🐈 猫咪等级</label><input id="dbgPetLv" type="number" min="1" value="1"></div>
        <div><label>全部技能等级</label><input id="dbgSkillLv" type="number" min="1" value="1"></div>
      </div>
      <div class="dbg-btns">
        <button type="button" id="dbgSkillAll">应用等级</button>
        <button type="button" id="dbgSkillUnlockAll">解锁全部</button>
        <button type="button" id="dbgSkillCards">+100 张卡</button>
      </div>
    </div>

    <div class="dbg-sec">
      <h4>🎁 礼盒</h4>
      <div class="dbg-btns">
        <button type="button" id="dbgGiftFill">一键满槽</button>
        <button type="button" id="dbgGiftClear">清空礼盒</button>
      </div>
    </div>

`,'dbg html');

/* 6) 清掉赛季变量 */
rep(`var dbgSeasonOverride='';      // v2.2.6：''=跟随日期，或 spring/summer/autumn/winter
`,'','dbg season var');

/* 7) 起始页标签文案 */
rep(`<div class="ult-season-tag" id="ultSeasonHome">赛季技能加载中…</div>`,
`<div class="ult-season-tag" id="ultSeasonHome">生效技能加载中…</div>`,'ult tag text');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
