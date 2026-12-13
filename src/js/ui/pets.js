/* ================= v1.2.0 我的宠物（心情/投喂已删除，只留等级） ================= */
const petEl={
  screen:document.getElementById('petScreen'),
  cat:document.getElementById('petCat'),
  levelInfo:document.getElementById('petLevelInfo'),
  skills:document.getElementById('petSkills'),
  upgrade:document.getElementById('upgradeBtn'),
  msg:document.getElementById('petMsg')
};
function petMsg(text){
  if(!petEl.msg) return;
  petEl.msg.innerHTML=text;
  clearTimeout(petMsg._t);
  petMsg._t=setTimeout(()=>{ if(petEl.msg) petEl.msg.textContent=''; },2400);
}
function petReductionText(level){
  const r=moodBurnReduction(level);
  return r>0?('每秒灼烧减免 -'+r.toFixed(1)):null;
}
function renderPet(){
  if(!petEl.screen) return;
  const v7=loadV7();
  const lv=v7.petLevel;
  const cfg=petCfgFor(lv);
  if(petEl.levelInfo){
    const lvColor=lv>=30?'#ffe680':(lv>=20?'#7fe9ff':'');
    const parts=['<span'+(lvColor?' style="color:'+lvColor+'"':'')+'>等级 '+lv+'</span>'];
    const red=petReductionText(lv); if(red) parts.push(red);
    parts.push('钥匙 🗝️ '+v7.keys);
    petEl.levelInfo.innerHTML=parts.join(' · ');
  }
  if(petEl.skills){
    const red=moodBurnReduction(lv);
    const s=[];
    if(red>0) s.push('<span class="pet-skill-on">🔥 灼烧减免 -'+red.toFixed(1)+'/秒（猫咪被动，不占技能槽）</span>');
    else s.push('🔒 灼烧减免（12 级解锁，每 2 级 -0.3，上限 -3.0/秒）');
    petEl.skills.innerHTML=s.join('<br>');
  }
  if(petEl.upgrade){
    const cost='（'+cfg.price+' '+ICO_COIN+(cfg.keyPrice>0?' + '+cfg.keyPrice+' 🗝️':'')+'）';
    petEl.upgrade.innerHTML='升级宠物'+cost;
    petEl.upgrade.disabled=v7.coins<cfg.price || v7.keys<cfg.keyPrice;
  }
  renderGiftPane();
  renderSkillPane();
  renderCoins();
}
/* ================= v3.0.0 宠物页：礼物 & 技能 ================= */
function petTab(name){
  const gift=document.getElementById('giftPane'), skill=document.getElementById('skillPane');
  const tg=document.getElementById('petTabGift'), ts=document.getElementById('petTabSkill');
  if(!gift||!skill) return;
  gift.style.display=name==='gift'?'':'none';
  skill.style.display=name==='skill'?'':'none';
  if(tg) tg.classList.toggle('active',name==='gift');
  if(ts) ts.classList.toggle('active',name==='skill');
  if(name==='gift') renderGiftPane(); else renderSkillPane();
}
function giftItemIcon(it){
  if(!it) return '❔';
  if(it.kind==='coin') return ICO_COIN;
  if(it.kind==='uni') return '🎟️';
  return (SKILL_MAP[it.id]&&SKILL_MAP[it.id].icon)||'🎴';
}
function giftItemName(it){
  if(!it) return '';
  if(it.kind==='coin') return '金币';
  if(it.kind==='uni') return '万能卡';
  return (SKILL_MAP[it.id]&&SKILL_MAP[it.id].name)||'技能卡';
}
function giftItemExtra(it){
  if(!it) return '';
  if(it.kind==='rare') return '稀有技能卡';
  if(it.kind==='epic') return '史诗技能卡';
  if(it.kind==='uni') return '可当任意技能卡';
  return '通用货币';
}
function renderGiftPane(){
  const box=document.getElementById('giftSlots'); if(!box) return;
  const slots=giftSlots();
  let html='';
  for(let i=0;i<GIFT_MAX;i++){
    const g=slots[i];
    if(!g){
      html+='<div class="gift-slot empty" data-i="'+i+'"><span class="gift-ico" style="opacity:.35">＋</span></div>';
    }else if(g.st==='lock'){
      html+='<div class="gift-slot lock" data-i="'+i+'"><span class="gift-ico">🎁</span></div>';
    }else if(g.st==='unlock'){
      html+='<div class="gift-slot unlocking" data-i="'+i+'"><span class="gift-ico">⏳</span><span class="gift-sub" id="giftCd'+i+'">'+fmtHMS(giftRemainMs(g))+'</span><span class="gift-fast">⚡'+giftInstantCost(g)+ICO_COIN+'</span></div>';
    }else{
      html+='<div class="gift-slot ready" data-i="'+i+'"><span class="gift-ico">📦</span></div>';
    }
  }
  box.innerHTML=html;
  const note=document.getElementById('giftNote');
  if(note){
    const v7=loadV7();
    const done=(v7.qa||0)%GIFT_QA_STEP;
    note.innerHTML='每做 '+GIFT_QA_STEP+' 道题得 1 个礼盒（进度 '+done+' / '+GIFT_QA_STEP+'）<br>解锁需要 12 小时 · 槽位满 3 个后不再获得';
  }
}
function updateGiftCd(){
  const slots=giftSlots();
  for(let i=0;i<GIFT_MAX;i++){
    const g=slots[i], el=document.getElementById('giftCd'+i);
    if(g&&g.st==='unlock'&&el) el.textContent=fmtHMS(giftRemainMs(g));
  }
}
function renderSkillPane(){
  const box=document.getElementById('skillList'); if(!box) return;
  const v7=loadV7();
  const cap=skillSlots();
  const onIds=(v7.skillOn||[]).filter(id=>skOwned(id));
  const note=document.getElementById('skillNote');
  if(note){
    note.innerHTML='生效中 <b style="color:#7fe9ff">'+Math.min(onIds.length,cap)+'</b> / '+cap
      +' · 猫咪 '+v7.petLevel+' 级（'+(v7.petLevel>=30?'30+ 可同时 3 个':v7.petLevel>=15?'15-29 可同时 2 个':'1-14 可同时 1 个')+'）<br>猫咪自带的灼烧减免不占槽位';
  }
  box.innerHTML=SKILL_DEFS.map(d=>{
    const e=skEntry(d.id), owned=!!e.own, lv=Math.max(1,e.lv||1);
    const on=owned&&onIds.indexOf(d.id)>=0;
    const cards=skCards(d.id);
    const sub=owned?('Lv.'+lv+' · '+skillModeText(d.id)):('🔒 卡牌 '+cards+' / '+SKILL_UNLOCK_CARDS);
    return '<div class="skill-item'+(on?' on':'')+'">'
      +'<div class="skill-ico '+d.rarity+'">'+d.icon+'</div>'
      +'<div class="skill-meta"><div class="skill-name">'+d.name+'<span class="skill-rar '+d.rarity+'">'+SKILL_RARITY[d.rarity].label+'</span></div>'
      +'<div class="skill-sub">'+sub+'</div></div>'
      +'<button class="skill-i" data-info="'+d.id+'">i</button>'
      +(owned
        ?'<button class="skill-on'+(on?' active':'')+'" data-toggle="'+d.id+'">'+(on?'生效中':'设为生效')+'</button>'
        :'<button class="skill-unlock" data-unlock="'+d.id+'"'+(cards>=SKILL_UNLOCK_CARDS?'':' disabled')+'>解锁</button>')
      +'</div>';
  }).join('');
}
function showSkillInfo(id){
  const d=SKILL_MAP[id]; if(!d) return;
  const e=skEntry(id), owned=!!e.own, L=Math.max(1,e.lv||1);
  const lines=[];
  lines.push((d.rarity==='epic'?'史诗技能':'稀有技能')+' · 生效模式：'+skillModeText(id));
  lines.push('');
  lines.push(d.desc);
  if(d.detail) lines.push(d.detail);
  lines.push('');
  if(owned){
    lines.push('当前 Lv.'+L+'：'+skillEffectText(id,L));
    lines.push('下一级 Lv.'+(L+1)+'：'+skillEffectText(id,L+1));
    const c=skillUpCost(L), card=skillCardCost(L);
    lines.push('升级消耗：'+c.gold+' '+ICO_COIN+(c.crystal?' + '+c.crystal+' '+ICO_CRYSTAL:'')+' + '+card+' 张技能卡');
    lines.push('持有：'+skCards(id)+' 张'+d.name+'卡 · 万能卡 '+skUni()+' 张');
  }else{
    lines.push('解锁需要集齐 '+SKILL_UNLOCK_CARDS+' 张「'+d.name+'」卡（万能卡不能用于解锁）。');
    lines.push('当前持有 '+skCards(id)+' 张。');
  }
  const btns=[];
  if(owned){
    btns.push({label:'升级到 Lv.'+(L+1),primary:true,fn:()=>{ const r=skillUpgrade(id); petMsg(r.msg||''); showSkillInfo(id); }});
  }else{
    btns.push({label:'用 '+SKILL_UNLOCK_CARDS+' 张卡解锁',primary:true,fn:()=>{ const r=skillUnlock(id); petMsg(r.msg||''); showSkillInfo(id); }});
  }
  btns.push({label:'关闭',fn:()=>{}});
  ultShowModal(d.icon+' '+d.name, lines.join('\n'), btns);
  const msg=document.getElementById('ultModalMsg');
  if(msg){ msg.style.whiteSpace='pre-line'; msg.style.textAlign='left'; msg.style.fontSize='.82rem'; }
}
function giftSlotClick(i){
  giftTick();
  const g=giftSlots()[i];
  if(!g) return;
  if(g.st==='lock'){
    const r=giftStartUnlock(i);
    if(!r.ok&&r.msg) petMsg(r.msg);
    else { AudioSys.sfx('click'); petMsg('礼盒开始解锁，12 小时后可打开～'); }
  }else if(g.st==='unlock'){
    giftBoxModal(i);
  }else if(g.st==='ready'){
    openGiftBox(i);
  }
}
function giftBoxModal(i){
  const g=giftSlots()[i];
  if(!g||g.st!=='unlock') return;
  const cost=giftInstantCost(g);
  ultShowModal('礼盒解锁中','剩余 '+fmtHMS(giftRemainMs(g))+' 后可打开。\n立即解锁需要 '+cost+' '+ICO_COIN+'。',[
    {label:'⚡ 立即解锁（'+cost+' '+ICO_COIN+'）',primary:true,fn:()=>{
      const r=giftInstantUnlock(i);
      if(!r.ok&&r.msg) petMsg(r.msg);
      else if(r.ok){ AudioSys.sfx('star'); petMsg('礼盒已解锁，点开看看吧～'); }
    }},
    {label:'继续等待',fn:()=>{}}
  ]);
  const msg=document.getElementById('ultModalMsg'); if(msg) msg.style.whiteSpace='pre-line';
}
/* ---- 开箱动画：盒子 → 开盖 → 8 张卡 → 清单 ---- */
let giftOpenState=null;
function openGiftBox(i){
  const v7=loadV7(), g=v7.gifts[i];
  if(!g||g.st!=='ready') return;
  v7.gifts.splice(i,1); saveV7(v7);      // 立即从槽里移除
  const items=giftItems();
  giftGrant(items);                       // 先落袋，动画只负责展示
  giftOpenState={items:items,idx:-1,phase:'box'};
  try{ renderPet(); renderCoins(); }catch(e){}
  const ov=document.getElementById('giftOpen'); if(!ov) return;
  ov.style.display='flex';
  const sum=document.getElementById('goSummary'); if(sum) sum.style.display='none';
  const card=document.getElementById('goCard'); if(card) card.classList.remove('show');
  const tip=document.getElementById('goTip'); if(tip){ tip.textContent='点一下打开礼盒'; tip.style.display=''; }
  const box=document.getElementById('goBox');
  if(box){ box.classList.remove('open','drop','fade'); box.style.display=''; void box.offsetWidth; box.classList.add('drop'); }
  const light=document.getElementById('goLight'); if(light){ light.classList.remove('burst'); light.style.display=''; }
  AudioSys.sfx('star');
}
function giftOpenClick(){
  const st=giftOpenState; if(!st) return;
  if(st.phase==='box'){
    st.phase='light';
    const box=document.getElementById('goBox'); if(box) box.classList.add('open');
    const light=document.getElementById('goLight'); if(light) light.classList.add('burst');
    const tip=document.getElementById('goTip'); if(tip) tip.textContent='';
    AudioSys.sfx('bomb');
    setTimeout(()=>{
      if(!giftOpenState) return;
      st.phase='cards'; st.idx=0;
      const box=document.getElementById('goBox');
      if(box){ box.classList.remove('drop'); box.classList.add('fade'); }
      showGiftCard();
    },620);
  }else if(st.phase==='cards'){
    st.idx++;
    if(st.idx<st.items.length) showGiftCard();
    else showGiftSummary();
  }
}
function showGiftCard(){
  const st=giftOpenState; if(!st) return;
  const it=st.items[st.idx]||{kind:'coin',n:0};
  const card=document.getElementById('goCard');
  if(!card) return;
  card.classList.remove('show'); void card.offsetWidth;
  const ico=document.getElementById('goIco'); if(ico) ico.innerHTML=giftItemIcon(it);   // v3.1.2：金币图标是 SVG 字符串，textContent 会把标签当文字显示
  const n=document.getElementById('goN'); if(n) n.textContent='×'+it.n;
  card.classList.add('show');
  const tip=document.getElementById('goTip');
  if(tip){ tip.style.display=''; tip.textContent='点击继续（'+(st.idx+1)+' / '+st.items.length+'）'; }
  AudioSys.sfx('click');
}
function showGiftSummary(){
  const st=giftOpenState; if(!st) return;
  st.phase='summary';
  const card=document.getElementById('goCard'); if(card) card.classList.remove('show');
  const tip=document.getElementById('goTip'); if(tip) tip.style.display='none';
  const box=document.getElementById('goBox'); if(box) box.style.display='none';
  const light=document.getElementById('goLight'); if(light) light.style.display='none';
  const list=document.getElementById('goSumList');
  if(list){
    list.innerHTML=st.items.map(it=>'<div class="go-sum-row"><span class="si">'+giftItemIcon(it)+'</span>'
      +'<span class="sn">'+giftItemName(it)+'<span style="display:block;font-size:.66rem;color:#9aa4d8;">'+giftItemExtra(it)+'</span></span>'
      +'<span class="sq">×'+it.n+'</span></div>').join('');
  }
  const sum=document.getElementById('goSummary'); if(sum) sum.style.display='flex';
  AudioSys.sfx('star');
}
function closeGiftOpen(){
  const ov=document.getElementById('giftOpen'); if(ov) ov.style.display='none';
  giftOpenState=null;
  try{ renderPet(); renderSkillPane(); }catch(e){}
}
function giftToast(){
  let t=document.getElementById('giftToast');
  if(!t){ t=document.createElement('div'); t.id='giftToast'; t.className='gift-toast'; document.body.appendChild(t); }
  t.textContent='🎁+1';
  t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  AudioSys.sfx('star');
  clearTimeout(t._tm);
  t._tm=setTimeout(()=>t.classList.remove('show'),1700);
}
/* 事件委托：这些元素在脚本之后才解析，统一挂到 document 上 */
document.addEventListener('click',ev=>{
  const tg=ev.target.closest('#petTabGift'), ts=ev.target.closest('#petTabSkill');
  if(tg) return petTab('gift');
  if(ts) return petTab('skill');
  const slot=ev.target.closest('#giftSlots .gift-slot');
  if(slot) return giftSlotClick(Number(slot.getAttribute('data-i')));
  const info=ev.target.closest('#skillList [data-info]');
  if(info) return showSkillInfo(info.getAttribute('data-info'));
  const tog=ev.target.closest('#skillList [data-toggle]');
  if(tog){
    const r=skillToggle(tog.getAttribute('data-toggle'));
    if(!r.ok&&r.msg) petMsg(r.msg); else AudioSys.sfx('click');
    return;
  }
  const unl=ev.target.closest('#skillList [data-unlock]');
  if(unl){ const r=skillUnlock(unl.getAttribute('data-unlock')); petMsg(r.msg||''); return; }
  if(ev.target.closest('.go-sum-close')) return closeGiftOpen();
  if(ev.target.closest('#giftOpen')&&giftOpenState&&ev.target.closest('.go-stage')) return giftOpenClick();
});
setInterval(()=>{
  const pet=document.getElementById('giftPane');
  if(pet&&pet.style.display!=='none'){ giftTick(); updateGiftCd(); }
},1000);
function petUpgrade(){
  const v7=loadV7();
  const cfg=petCfgFor(v7.petLevel);
  if(v7.coins<cfg.price){ petMsg('金币不够升级～'); return; }
  if(v7.keys<cfg.keyPrice){ petMsg('钥匙不够升级～'); return; }
  v7.coins-=cfg.price;
  v7.keys-=cfg.keyPrice;
  v7.petLevel+=1;
  saveV7(v7);
  renderPet();
  petMsg('升级成功！现在是 '+v7.petLevel+' 级猫咪！');
}
if(petEl.upgrade) petEl.upgrade.addEventListener('click',petUpgrade);
document.getElementById('modePet').addEventListener('click',()=>secretShow('pet'));
document.getElementById('petBackMenu').addEventListener('click',()=>secretShow('menu'));
document.getElementById('rankEntryBtn').addEventListener('click',()=>secretShow('rank'));
document.getElementById('rankBackBtn').addEventListener('click',()=>secretShow('pet'));

