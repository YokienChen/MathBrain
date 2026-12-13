/* v2.5.0：设置面板交互（v2.5.1：面板 DOM 在脚本之后，需等文档就绪再绑定） */
function initSettingsUI(){
  const modal=document.getElementById('settingsModal'), btn=document.getElementById('settingsBtn');
  const closeBtn=document.getElementById('setCloseBtn');
  if(!modal||!btn) return;
  const el=id=>document.getElementById(id);
  function sync(){
    el('setPauseNow').checked=settings.pauseNow;
    el('setPauseNowVal').textContent=settings.pauseNow?'开':'关';
    el('setUsername').value=settings.username;
    [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],
     ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{
      el(a[0]).value=settings[a[1]];
      el(a[2]).textContent=(a[1]==='font'||a[1]==='model')?(settings[a[1]]/100).toFixed(2)+a[3]:String(settings[a[1]]);
    });
    el('setMusicPitch').value=settings.bgmPitch;
    el('setMusicPitchVal').textContent=(settings.bgmPitch>0?'+':'')+settings.bgmPitch;
    el('setSfxPitch').value=settings.sfxPitch;
    el('setSfxPitchVal').textContent=(settings.sfxPitch>0?'+':'')+settings.sfxPitch;
    if(el('setFxLevel')){ el('setFxLevel').value=String(settings.fx); el('setFxLevelVal').textContent=['关闭','精简','全开（推荐）'][settings.fx]||'全开（推荐）'; }
  }
  btn.addEventListener('click',()=>{ AudioSys.ensure(); sync(); modal.style.display='flex'; });
  if(closeBtn) closeBtn.addEventListener('click',()=>{ saveSettings(); modal.style.display='none'; });
  modal.addEventListener('click',e=>{ if(e.target===modal){ saveSettings(); modal.style.display='none'; } });
  el('setPauseNow').addEventListener('change',e=>{ settings.pauseNow=e.target.checked; el('setPauseNowVal').textContent=settings.pauseNow?'开':'关'; saveSettings(); });
  el('setUsername').addEventListener('input',e=>{ settings.username=String(e.target.value).replace(/[<>]/g,'').slice(0,12); saveSettings(); });
  el('setUsername').addEventListener('blur',e=>{ settings.username=String(e.target.value).replace(/[<>]/g,'').trim().slice(0,12)||'玩家'; e.target.value=settings.username; saveSettings(); });
  [['setMusicVol','music','setMusicVolVal',''],['setSfxVol','sfx','setSfxVolVal',''],
   ['setFontScale','font','setFontScaleVal','×'],['setModelScale','model','setModelScaleVal','×']].forEach(a=>{
    el(a[0]).addEventListener('input',e=>{
      settings[a[1]]=Number(e.target.value);
      el(a[2]).textContent=(a[1]==='font'||a[1]==='model')?(settings[a[1]]/100).toFixed(2)+a[3]:String(settings[a[1]]);
      AudioSys.sync(); applyDisplaySettings(); saveSettings();
    });
  });
  el('setMusicPitch').addEventListener('input',e=>{
    settings.bgmPitch=Number(e.target.value);
    el('setMusicPitchVal').textContent=(settings.bgmPitch>0?'+':'')+settings.bgmPitch;
    AudioSys.applyPitch(); saveSettings();
  });
  el('setSfxPitch').addEventListener('input',e=>{
    settings.sfxPitch=Number(e.target.value);
    el('setSfxPitchVal').textContent=(settings.sfxPitch>0?'+':'')+settings.sfxPitch;
    saveSettings();
  });
  el('setSfxPitch').addEventListener('change',()=>{ if(settings.sfx>0) AudioSys.sfx('star'); });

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
          if(!Number.isFinite(v)){ v=DEFAULT_SETTINGS[key]; }       // 奇怪字符 → 默认值（默认值本身就是百分比，不能再乘 100）
          else if(scale) v=Math.round(v*100);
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
}
/* v3.1.1：设置标题旁的小 i —— 游戏说明弹窗 */
function initHelpUI(){
  const modal=document.getElementById('helpModal'), btn=document.getElementById('helpBtn');
  const closeBtn=document.getElementById('helpCloseBtn');
  if(!modal||!btn) return;
  const open=()=>{ modal.style.display='flex'; };
  const close=()=>{ modal.style.display='none'; };
  btn.addEventListener('click',open);
  if(closeBtn) closeBtn.addEventListener('click',close);
  modal.addEventListener('click',e=>{ if(e.target===modal) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&modal.style.display==='flex') close(); });
}
function initSettingsAndHelp(){
  initSettingsUI();
  initHelpUI();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initSettingsAndHelp);
else initSettingsAndHelp();
const HISTORY_KEY = 'mathbrain_stage_history_v2';   // v2: 按模式分别记录
const HISTORY_SIZE = 10;
let startStage = 1;     // 本局起点（由历史最高关决定）
let currentStage = 1;
let life = MAX_LIFE;
let score = 0;
let streak = 0;
let wrongStreak = 0;         // v8.7：连续错误数（比大小扣血公式用；答对清零、答错+1）
let currentInput = "";
let currentProblem = "";
let currentAnswer;       // calc: BigInt 数值 | compare: '<' '=' '>'
let startTime = 0;
let lifeInterval = null;
let gameActive = false;
let answerLocked = false;    // 判题锁：答对后到下一题生成前，禁止重复判题
let noSpecialCount = 0;      // 比大小模式：π/e 连续未出现计数（保底5用）
let noDoubleExpCount = 0;    // 比大小模式：双指数题连续未出现计数（保底3用）

