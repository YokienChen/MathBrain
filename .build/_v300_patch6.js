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

/* ---------- 1. 宠物页 HTML ---------- */
cut('<div class="screen pet-screen" id="petScreen">','<div class="screen rank-screen" id="rankScreen">',
`<div class="screen pet-screen" id="petScreen">
    <button class="secret-back" id="petBackMenu" style="align-self:flex-start;">← 主菜单</button>
    <h2 style="color:#ffe680;letter-spacing:4px;">我 的 宠 物</h2>
    <div class="pet-cat" id="petCat">🐈</div>
    <div class="pet-desc">可爱的宠物生来就是为了与你作伴，悉心照顾你的宠物，打败更强的敌人！</div>
    <div class="pet-info" id="petLevelInfo">等级 1 · 钥匙 🗝️ 0</div>
    <div class="pet-skills" id="petSkills"></div>
    <div class="pet-actions">
      <button class="pet-btn upgrade" id="upgradeBtn">升级宠物</button>
      <button class="pet-btn rank-entry" id="rankEntryBtn">📊 排行榜</button>
    </div>

    <div class="pet-tabs">
      <button class="pet-tab active" id="petTabGift">🎁 礼物</button>
      <button class="pet-tab" id="petTabSkill">📜 技能</button>
    </div>
    <div class="pet-pane" id="giftPane">
      <div class="gift-slots" id="giftSlots"></div>
      <div class="gift-note" id="giftNote"></div>
    </div>
    <div class="pet-pane" id="skillPane" style="display:none;">
      <div class="skill-note" id="skillNote"></div>
      <div class="skill-list" id="skillList"></div>
    </div>

    <div class="pet-msg" id="petMsg"></div>
  </div>

  `,'pet html');

/* ---------- 2. 样式 ---------- */
rep(`.pet-msg{font-size:.85rem;color:#ffd54f;min-height:20px;}`,
`.pet-msg{font-size:.85rem;color:#ffd54f;min-height:20px;}
/* ===== v3.0.0 礼物 / 技能分页 ===== */
.pet-tabs{display:flex;gap:8px;margin-top:4px;width:100%;max-width:480px;}
.pet-tab{flex:1;padding:9px 10px;border-radius:12px;border:1px solid rgba(160,140,255,.35);background:rgba(20,20,50,.6);color:#b9a6ff;font-size:.9rem;font-weight:bold;cursor:pointer;transition:.16s;}
.pet-tab.active{background:linear-gradient(160deg,rgba(96,74,190,.95),rgba(42,30,96,.95));color:#fff;border-color:#b9a6ff;box-shadow:0 0 14px rgba(150,120,255,.45);}
.pet-pane{width:100%;max-width:480px;border:1px solid rgba(160,140,255,.22);border-radius:14px;background:rgba(10,12,32,.5);padding:12px;}
.gift-slots{display:flex;gap:10px;justify-content:center;}
.gift-slot{width:92px;height:100px;border-radius:16px;border:1px dashed rgba(160,140,255,.3);background:rgba(255,255,255,.035);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;transition:.18s;position:relative;}
.gift-slot.empty{cursor:default;opacity:.45;}
.gift-slot.lock{border-style:solid;border-color:rgba(255,214,64,.6);background:linear-gradient(160deg,rgba(120,80,20,.5),rgba(40,26,6,.75));box-shadow:0 0 14px rgba(255,180,0,.25);}
.gift-slot.lock:active{transform:scale(.96);}
.gift-slot.unlocking{border-style:solid;border-color:#7fe9ff;background:linear-gradient(160deg,rgba(20,70,120,.6),rgba(8,20,45,.85));}
.gift-slot.ready{border-style:solid;border-color:#7cffb2;background:linear-gradient(160deg,rgba(20,120,70,.55),rgba(6,40,24,.85));box-shadow:0 0 18px rgba(80,255,160,.4);animation:giftGlow 1.6s ease-in-out infinite;}
@keyframes giftGlow{0%,100%{box-shadow:0 0 14px rgba(80,255,160,.28)}50%{box-shadow:0 0 24px rgba(80,255,160,.6)}}
.gift-ico{font-size:2.3rem;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));}
.gift-sub{font-size:.6rem;color:#cfe9ff;font-variant-numeric:tabular-nums;}
.gift-fast{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);font-size:.58rem;background:#ffb300;color:#3a2600;border-radius:99px;padding:1px 7px;font-weight:bold;white-space:nowrap;}
.gift-note,.skill-note{font-size:.7rem;color:#a9b0d8;line-height:1.65;margin-top:10px;text-align:center;}
.skill-list{display:flex;flex-direction:column;gap:8px;margin-top:8px;}
.skill-item{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);}
.skill-item.on{border-color:rgba(127,233,255,.55);background:linear-gradient(135deg,rgba(28,86,136,.5),rgba(20,20,50,.55));}
.skill-ico{width:34px;height:34px;flex:0 0 34px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;border-radius:10px;background:rgba(0,0,0,.35);}
.skill-ico.epic{box-shadow:0 0 12px rgba(206,147,216,.65);background:rgba(80,40,120,.5);}
.skill-meta{flex:1;min-width:0;text-align:left;}
.skill-name{font-size:.85rem;font-weight:bold;color:#eef1ff;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.skill-rar{font-size:.58rem;padding:1px 6px;border-radius:99px;font-weight:normal;}
.skill-rar.rare{background:rgba(127,233,255,.16);color:#7fe9ff;border:1px solid rgba(127,233,255,.4);}
.skill-rar.epic{background:rgba(206,147,216,.16);color:#e1bee7;border:1px solid rgba(206,147,216,.45);}
.skill-sub{font-size:.66rem;color:#9aa4d8;margin-top:2px;}
.skill-i{width:22px;height:22px;flex:0 0 22px;border-radius:50%;border:1px solid #7f8bc8;background:rgba(0,0,0,.35);color:#cfd6ff;font-size:.72rem;font-weight:bold;cursor:pointer;line-height:1;padding:0;}
.skill-on,.skill-unlock{font-size:.66rem;padding:5px 7px;border-radius:9px;cursor:pointer;border:1px solid rgba(127,233,255,.5);background:rgba(20,60,90,.6);color:#bfe9ff;white-space:nowrap;}
.skill-on.active{background:linear-gradient(135deg,#00c853,#008c3f);border-color:#69f0ae;color:#fff;font-weight:bold;}
.skill-unlock{background:linear-gradient(135deg,#ffb300,#f57f17);border-color:#ffd54f;color:#2a1a00;font-weight:bold;}
.skill-unlock:disabled{opacity:.45;cursor:not-allowed;}
@media(max-width:400px){
  .gift-slot{width:84px;height:92px;}
  .gift-ico{font-size:2rem;}
  .skill-item{gap:6px;padding:7px 8px;}
  .skill-name{font-size:.8rem;}
}
/* ===== v3.0.0 礼盒开箱 ===== */
.gift-open{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#101a3a 0%,#05070f 72%);}
.go-stage{position:relative;width:100%;max-width:520px;height:100%;display:flex;align-items:center;justify-content:center;perspective:900px;}
.go-box{position:relative;width:150px;height:128px;cursor:pointer;transform-style:preserve-3d;}
.go-box.drop{animation:goDrop .95s cubic-bezier(.2,1.3,.4,1) both;}
@keyframes goDrop{0%{transform:translateY(-60vh) rotate(-7deg) scale(.82);opacity:0}55%{opacity:1}78%{transform:translateY(10px) rotate(2deg) scale(1.02)}100%{transform:translateY(0) rotate(0) scale(1)}}
.go-body{position:absolute;left:0;right:0;bottom:0;height:94px;border-radius:10px;background:linear-gradient(160deg,#f4511e,#8e0000 80%);box-shadow:inset 0 -14px 26px rgba(0,0,0,.4),0 18px 44px rgba(229,57,53,.4);}
.go-ribbon-v{position:absolute;left:50%;top:0;bottom:0;width:20px;transform:translateX(-50%);background:linear-gradient(90deg,#ffd54f,#ffb300,#ffd54f);box-shadow:0 0 12px rgba(255,193,7,.5);}
.go-ribbon-h{position:absolute;left:0;right:0;bottom:86px;height:18px;background:linear-gradient(180deg,#ffd54f,#ffb300);box-shadow:0 0 12px rgba(255,193,7,.5);}
.go-bow{position:absolute;left:50%;top:-18px;transform:translateX(-50%);font-size:1.9rem;filter:drop-shadow(0 0 10px rgba(255,213,79,.8));}
.go-lid{position:absolute;left:-9px;right:-9px;top:-14px;height:38px;border-radius:9px;background:linear-gradient(160deg,#ff7043,#b71c1c);transform-origin:50% 100%;transition:transform .6s cubic-bezier(.3,1.4,.5,1);box-shadow:0 8px 18px rgba(0,0,0,.45);}
.go-lid::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:20px;transform:translateX(-50%);background:linear-gradient(90deg,#ffd54f,#ffb300,#ffd54f);}
.go-box.open .go-lid{transform:rotateX(-118deg) translateY(-10px);}
.go-light{position:absolute;width:360px;height:360px;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,#fff 0%,rgba(255,255,255,.8) 22%,rgba(170,220,255,.28) 44%,rgba(120,180,255,0) 70%);}
.go-light.burst{animation:goBurst .9s ease-out forwards;}
@keyframes goBurst{0%{opacity:0;transform:scale(.25)}30%{opacity:1;transform:scale(1)}100%{opacity:.32;transform:scale(1.25)}}
.go-card{position:absolute;width:min(72vw,250px);aspect-ratio:4/3;border-radius:18px;opacity:0;pointer-events:none;
  background:linear-gradient(160deg,#1a3a8f 0%,#0a1436 72%);
  border:1px solid rgba(127,233,255,.55);
  box-shadow:0 22px 55px rgba(0,0,0,.65),0 0 42px rgba(80,180,255,.35),inset 0 0 30px rgba(60,120,255,.25);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;}
.go-card.show{animation:goCard .5s cubic-bezier(.2,1.5,.4,1) forwards;}
@keyframes goCard{0%{opacity:0;transform:translateY(46px) scale(.45) rotateX(72deg)}55%{opacity:1}100%{opacity:1;transform:translateY(0) scale(1) rotateX(0)}}
.go-ico{font-size:4.6rem;line-height:1;filter:drop-shadow(0 0 18px rgba(255,255,255,.6));}
.go-n{font-size:1.55rem;font-weight:800;color:#ffe680;text-shadow:0 0 14px rgba(255,213,79,.6);}
.go-tip{position:absolute;bottom:9%;font-size:.9rem;color:#cfd6ff;letter-spacing:1px;text-shadow:0 0 12px rgba(120,150,255,.6);}
.go-summary{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;background:rgba(4,7,18,.82);z-index:3;}
.go-sum-title{font-size:1.3rem;font-weight:800;color:#ffe680;letter-spacing:2px;}
.go-sum-list{width:100%;max-width:340px;max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px;}
.go-sum-row{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(127,233,255,.18);font-size:.9rem;}
.go-sum-row .si{font-size:1.3rem;}
.go-sum-row .sn{flex:1;text-align:left;color:#e8ecff;}
.go-sum-row .sq{color:#ffe680;font-weight:bold;}
.go-sum-close{margin-top:10px;padding:11px 40px;border-radius:99px;border:1px solid #7fe9ff;background:linear-gradient(135deg,#1e88e5,#0d47a1);color:#fff;font-weight:bold;font-size:1rem;cursor:pointer;}
.gift-toast{position:fixed;left:50%;top:22%;font-size:2rem;font-weight:800;color:#ffe680;text-shadow:0 0 20px rgba(255,213,79,.95),0 0 44px rgba(255,150,0,.7);opacity:0;pointer-events:none;z-index:10001;transform:translate(-50%,10px) scale(.6);}
.gift-toast.show{animation:giftToast 1.7s ease-out forwards;}
@keyframes giftToast{0%{opacity:0;transform:translate(-50%,12px) scale(.6)}22%{opacity:1;transform:translate(-50%,-6px) scale(1.18)}68%{opacity:1;transform:translate(-50%,-16px) scale(1)}100%{opacity:0;transform:translate(-50%,-46px) scale(.94)}}`,'pet css');

/* ---------- 3. 渲染逻辑替换 ---------- */
cut('function seasonIconHTML(id){','function petUpgrade(){',
`/* ================= v3.0.0 宠物页：礼物 & 技能 ================= */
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
  if(it.kind==='coin') return '🪙';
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
      html+='<div class="gift-slot unlocking" data-i="'+i+'"><span class="gift-ico">⏳</span><span class="gift-sub" id="giftCd'+i+'">'+fmtHMS(giftRemainMs(g))+'</span><span class="gift-fast">⚡'+giftInstantCost(g)+'🪙</span></div>';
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
  lines.push(d.detail);
  lines.push('');
  if(owned){
    lines.push('当前 Lv.'+L+'：'+skillEffectText(id,L));
    lines.push('下一级 Lv.'+(L+1)+'：'+skillEffectText(id,L+1));
    const c=skillUpCost(L), card=skillCardCost(L);
    lines.push('升级消耗：'+c.gold+' 🪙'+(c.crystal?' + '+c.crystal+' 💎':'')+' + '+card+' 张技能卡');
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
  ultShowModal(d.icon+' '+d.name, lines.join('\\n'), btns);
  const msg=document.getElementById('ultModalMsg');
  if(msg){ msg.style.whiteSpace='pre-line'; msg.style.textAlign='left'; msg.style.fontSize='.82rem'; }
}
function giftSlotClick(i){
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
  ultShowModal('礼盒解锁中','剩余 '+fmtHMS(giftRemainMs(g))+' 后可打开。\\n立即解锁需要 '+cost+' 🪙（按剩余分钟上取整）。',[
    {label:'⚡ 立即解锁（'+cost+' 🪙）',primary:true,fn:()=>{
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
  if(box){ box.classList.remove('open','drop'); void box.offsetWidth; box.classList.add('drop'); }
  const light=document.getElementById('goLight'); if(light) light.classList.remove('burst');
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
    setTimeout(()=>{ if(!giftOpenState) return; st.phase='cards'; st.idx=0; showGiftCard(); },620);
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
  const ico=document.getElementById('goIco'); if(ico) ico.textContent=giftItemIcon(it);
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
`,'pet render');

/* ---------- 4. renderPet 内容更新 ---------- */
rep(`  if(petEl.skills){
    const s=[];
    s.push(hasSteadfast(lv)?'<span class="pet-skill-on">✨ 不屈意志已解锁（生命归零时 5 秒不死）</span>':'🔒 不屈意志（20 级解锁）');
    s.push(hasHardShield(lv)?'<span class="pet-skill-on">🛡 硬核护盾已解锁（每局首次挨刀免伤）</span>':'🔒 硬核护盾（30 级解锁）');
    if(lv<12) s.push('🔒 灼烧减免（12 级解锁，每 2 级 -0.3，上限 -3.0/秒）');
    petEl.skills.innerHTML=s.join('<br>');
  }`,
`  if(petEl.skills){
    const red=moodBurnReduction(lv);
    const s=[];
    if(red>0) s.push('<span class="pet-skill-on">🔥 灼烧减免 -'+red.toFixed(1)+'/秒（猫咪被动，不占技能槽）</span>');
    else s.push('🔒 灼烧减免（12 级解锁，每 2 级 -0.3，上限 -3.0/秒）');
    s.push('技能改为永久保留，最多同时生效 '+skillSlots()+' 个');
    petEl.skills.innerHTML=s.join('<br>');
  }`,'renderPet skills');

rep(`  renderSeasonPanel();
  renderCoins();
}`,
`  renderGiftPane();
  renderSkillPane();
  renderCoins();
}`,'renderPet tail');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
