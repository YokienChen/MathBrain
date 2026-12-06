const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS '+label);
  s=s.replace(a,b); console.log('ok',label);
}

/* 1) 起始页技能标签 */
rep(`  if(ultBestLabel) ultBestLabel.textContent='最高达到：第 '+ultLoad().maxStage+' 关';
  if(ultSeasonHome){
    const si=seasonInfo();
    ultSeasonHome.textContent=si.name+' · '+si.skill+(si.unlocked?' Lv.'+si.level:'（15级解锁）');
  }`,
`  if(ultBestLabel) ultBestLabel.textContent='最高达到：第 '+ultLoad().maxStage+' 关';
  if(ultSeasonHome){
    const ids=activeSkillIds('ult');
    ultSeasonHome.textContent=ids.length?('生效技能：'+ids.map(id=>SKILL_MAP[id].name).join(' · ')):'未设置生效技能';
  }`,'ultSeasonHome');

/* 2) 克隆体 DOM */
rep(`        <div class="ult-blue-wrap" id="ultYellowWrap" style="display:none;"><span class="ult-blue-emoji">🟨</span><div class="ult-bar"><div class="fill yellow" id="ultYellowFill" style="width:0%;"></div><span class="pct" id="ultYellowPct">0%</span></div></div>
      </div>
      <div class="ult-mid">`,
`        <div class="ult-blue-wrap" id="ultYellowWrap" style="display:none;"><span class="ult-blue-emoji">🟨</span><div class="ult-bar"><div class="fill yellow" id="ultYellowFill" style="width:0%;"></div><span class="pct" id="ultYellowPct">0%</span></div></div>
      </div>
      <div class="ult-clone" id="ultCloneFighter" style="display:none;">
        <div class="clone-timer" id="ultCloneTimer">0:00</div>
        <div class="clone-svg" id="ultCloneSvg"></div>
        <div class="name">克 隆 体</div>
      </div>
      <div class="ult-mid">`,'clone dom');

/* 3) 技能按钮行 */
rep(`      <button class="ult-skill-btn" id="ultYellowBtn" style="display:none;">🟨<span class="ult-skill-count" id="ultYellowCount">0</span></button>`,
`      <button class="ult-skill-btn" id="ultYellowBtn" style="display:none;">🟨<span class="ult-skill-count" id="ultYellowCount">0</span></button>
      <button class="ult-skill-btn clone-btn" id="ultCloneBtn" style="display:none;">🪞<span class="ult-skill-count" id="ultCloneCount">1</span></button>`,'clone btn');

/* 4) 元素引用与事件绑定 */
rep(`const ultResumeBtn=document.getElementById('ultResumeBtn');`,
`const ultCloneBtn=document.getElementById('ultCloneBtn');
const ultCloneCount=document.getElementById('ultCloneCount');
const ultCloneFighter=document.getElementById('ultCloneFighter');
const ultCloneTimer=document.getElementById('ultCloneTimer');
if(ultCloneFighter){
  // 克隆体复用勇士的造型，降低透明度即可（渐变 id 重复不影响观感）
  const src=document.querySelector('#ultHeroFighter > svg');
  const box=document.getElementById('ultCloneSvg');
  if(src&&box) box.innerHTML=src.outerHTML;
}
if(ultCloneBtn) ultCloneBtn.addEventListener('click',()=>ultUseClone(false));
const ultResumeBtn=document.getElementById('ultResumeBtn');`,'clone bind');

/* 5) 样式 */
rep(`.ult-fighter{display:flex;flex-direction:column;align-items:center;gap:3px;flex:0 0 100px;}`,
`.ult-fighter{display:flex;flex-direction:column;align-items:center;gap:3px;flex:0 0 100px;position:relative;}
/* v3.0.0 克隆体：叠在本体右侧的半透明分身，不额外占宽度 */
.ult-clone{
  position:absolute;left:calc(50% + 22px);bottom:22px;transform:translateX(-50%);
  width:76px;display:flex;flex-direction:column;align-items:center;gap:1px;
  opacity:.62;pointer-events:none;z-index:4;
  filter:drop-shadow(0 0 10px rgba(127,233,255,.85)) saturate(.7) brightness(1.15);
  transition:opacity .3s;
}
.ult-clone.gone{opacity:.18;filter:none;}
.ult-clone .clone-svg svg{width:66px;height:76px;}
.ult-clone .clone-timer{font-size:.6rem;color:#0b1020;background:#7fe9ff;border-radius:99px;padding:0 6px;font-weight:bold;font-variant-numeric:tabular-nums;}
.ult-clone .name{font-size:.62rem;color:#7fe9ff;letter-spacing:0;}
.ult-skill-btn.clone-btn{background:linear-gradient(150deg,rgba(20,60,120,.9),rgba(8,20,45,.95));border-color:#7fe9ff;color:#e3f8ff;}`,'clone css');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
