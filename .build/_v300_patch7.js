const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS '+label);
  s=s.replace(a,b); console.log('ok',label);
}

/* 1) 开箱覆盖层 HTML */
rep('<!-- DBG_CONSOLE_HTML_START -->',
`<!-- v3.0.0 礼盒开箱（全屏） -->
<div class="gift-open" id="giftOpen" style="display:none;">
  <div class="go-stage">
    <div class="go-box" id="goBox">
      <div class="go-body"></div>
      <div class="go-ribbon-v"></div>
      <div class="go-ribbon-h"></div>
      <div class="go-bow">🎀</div>
      <div class="go-lid"></div>
    </div>
    <div class="go-light" id="goLight"></div>
    <div class="go-card" id="goCard">
      <div class="go-ico" id="goIco">🪙</div>
      <div class="go-n" id="goN">×1</div>
    </div>
    <div class="go-tip" id="goTip">点一下打开礼盒</div>
    <div class="go-summary" id="goSummary">
      <div class="go-sum-title">您获得了：</div>
      <div class="go-sum-list" id="goSumList"></div>
      <button class="go-sum-close" id="goSumClose">收下</button>
    </div>
  </div>
</div>

<!-- DBG_CONSOLE_HTML_START -->`,'gift overlay');

/* 2) 三个模式统计题数 */
rep(`  if(correct){
    answerLocked=true;                       // 立刻上锁，防止连点重复得分/回血`,
`  countQuestion();                           // v3.0.0：每 30 题一个礼盒
  if(correct){
    answerLocked=true;                       // 立刻上锁，防止连点重复得分/回血`,'main count');

rep(`  s.locked=true;
  const elapsed=(performance.now()-s.qStart)/1000;`,
`  s.locked=true;
  countQuestion();
  const elapsed=(performance.now()-s.qStart)/1000;`,'secret count');

rep(`  s.locked=true;
  const q=s.q;`,
`  s.locked=true;
  countQuestion();
  const q=s.q;`,'ult count');

/* 3) 秘境退出不再冒「做完这题再休息」 */
rep(`function secretExit(){
  const s=secretState;
  if(s){ s.active=false;s.paused=false;s.pauseArmed=false;clearTimeout(s.steadfastTimer); }`,
`function hideOpTip(){ const t=document.getElementById('opTip'); if(t) t.classList.remove('show'); }
function secretExit(){
  const s=secretState;
  hideOpTip();                                   // v3.0.0：已经退出就别再提示「做完这题再休息」
  if(s){ s.active=false;s.paused=false;s.pauseArmed=false;clearTimeout(s.steadfastTimer); }`,'secretExit tip');

rep(`document.getElementById('secretBackList').addEventListener('click',(e)=>{
  showOpTip(e.currentTarget,PAUSE_NOTE);  // v2.2.7：退出键冒出提示气泡
  if(secretState){`,
`document.getElementById('secretBackList').addEventListener('click',(e)=>{
  hideOpTip();                            // v3.0.0：直接退出，不再提示「做完这题再休息」
  if(secretState){`,'backlist tip');

/* 4) 暂停键方形 */
rep(`.pause-btn{
  position:absolute;top:-6px;left:96px;
  background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.22);
  color:#cfc7f5;font-size:.85rem;padding:6px 12px;border-radius:8px;
  cursor:pointer;transition:all .2s;z-index:5;
}`,
`.pause-btn{
  position:absolute;top:-6px;left:96px;
  background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.22);
  color:#cfc7f5;font-size:.95rem;padding:0;border-radius:9px;
  width:34px;height:34px;display:flex;align-items:center;justify-content:center;line-height:1;
  cursor:pointer;transition:all .2s;z-index:5;
}`,'pause square base');

rep(`  .quit-btn,.pause-btn{top:40px;font-size:.72rem;padding:5px 8px;}
  .quit-btn{left:0;}
  .pause-btn{left:auto;right:0;}`,
`  .quit-btn{top:40px;font-size:.72rem;padding:5px 8px;}
  .quit-btn{left:0;}
  .pause-btn{top:40px;left:auto;right:0;width:32px;height:32px;padding:0;font-size:.9rem;}`,'pause square 600');

rep(`.pause-btn{left:0;}`,
`.pause-btn{left:0;width:32px;height:32px;padding:0;}`,'pause square 400');

rep(`.secret-pause{padding:8px 12px;}`,
`.secret-pause{padding:0;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 36px;}`,'secret pause square');

/* 5) 设置：删除语音行、字体/模型范围、可输入数字 */
rep(`      <div class="set-row"><label for="setVoiceVol">语音</label><input type="range" id="setVoiceVol" min="0" max="100" step="1"><span class="set-val" id="setVoiceVolVal">0</span></div>
`,'','remove voice row');

rep(`<input type="range" id="setFontScale" min="30" max="300" step="5">`,
`<input type="range" id="setFontScale" min="45" max="175" step="5">`,'font range');
rep(`<input type="range" id="setModelScale" min="30" max="300" step="5">`,
`<input type="range" id="setModelScale" min="45" max="175" step="5">`,'model range');

rep(`  ['music','sfx','voice','font','model'].forEach(k=>{ s[k]=Math.max(k==='font'||k==='model'?30:0,Math.min(k==='font'||k==='model'?300:100,Number(s[k])||0)); });`,
`  ['music','sfx','voice','font','model'].forEach(k=>{ s[k]=Math.max(k==='font'||k==='model'?45:0,Math.min(k==='font'||k==='model'?175:100,Number(s[k])||0)); });`,'settings clamp');

/* 6) 设置面板脚本：去掉语音、加可编辑数字 */
rep(`    [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],['setVoiceVol','voice','setVoiceVolVal',''],
     ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{`,
`    [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],
     ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{`,'sync rows');

rep(`  [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],['setVoiceVol','voice','setVoiceVolVal',''],
   ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{`,
`  [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],
   ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{`,'bind rows');

rep(`  el('setSfxPitch').addEventListener('change',()=>{ if(settings.sfx>0) AudioSys.sfx('star'); });
}`,
`  el('setSfxPitch').addEventListener('change',()=>{ if(settings.sfx>0) AudioSys.sfx('star'); });

  /* v3.0.0：点数值可以直接输入；超界取边界，乱输回默认值 */
  function bindEditable(spanId,key,inputId){
    const span=document.getElementById(spanId), range=document.getElementById(inputId);
    if(!span||!range) return;
    const scale=(key==='font'||key==='model');
    const show=v=>scale?((v/100).toFixed(2)+'×'):String(v);
    span.style.cursor='text';
    span.title='点击输入';
    span.addEventListener('click',()=>{
      if(span.dataset.editing==='1') return;
      span.dataset.editing='1';
      span.innerHTML='<input class="set-edit" type="text" inputmode="decimal" value="'+show(settings[key])+'">';
      const inp=span.querySelector('input');
      inp.focus(); inp.select();
      const finish=commit=>{
        if(span.dataset.editing!=='1') return;
        span.dataset.editing='';
        if(commit){
          let v=parseFloat(inp.value);
          if(!Number.isFinite(v)) v=DEFAULT_SETTINGS[key];          // 奇怪字符 → 默认值
          if(scale) v=Math.round(v*100);
          const lo=Number(range.min), hi=Number(range.max);
          v=Math.max(lo,Math.min(hi,Math.round(v)));                // 超界取边界
          settings[key]=v;
          range.value=v;
          AudioSys.sync(); applyDisplaySettings(); saveSettings();
        }
        span.textContent=show(settings[key]);
      };
      inp.addEventListener('keydown',ev=>{
        if(ev.key==='Enter'){ ev.preventDefault(); finish(true); }
        else if(ev.key==='Escape'){ ev.preventDefault(); finish(false); }
      });
      inp.addEventListener('blur',()=>finish(true));
    });
  }
  [['setMusicVolVal','music','setMusicVol'],['setSfxVolVal','sfx','setSfxVol'],
   ['setFontScaleVal','font','setFontScale'],['setModelScaleVal','model','setModelScale'],
   ['setMusicPitchVal','bgmPitch','setMusicPitch'],['setSfxPitchVal','sfxPitch','setSfxPitch']].forEach(a=>bindEditable(a[0],a[1],a[2]));
}`,'editable values');

/* 输入框样式 */
rep(`.set-row .set-val{flex:0 0 44px;text-align:right;color:#ffd54f;font-variant-numeric:tabular-nums;}`,
`.set-row .set-val{flex:0 0 44px;text-align:right;color:#ffd54f;font-variant-numeric:tabular-nums;}
.set-row .set-val input.set-edit{width:48px;background:#0f1430;border:1px solid #ffd54f;border-radius:6px;color:#ffe680;font-size:.8rem;text-align:right;padding:1px 3px;font-family:inherit;}`,'editable css');

fs.writeFileSync(p,s.replace(/\n/g,'\r\n'),'utf8');
console.log('done');
