/* ---------- 两段式：保存退出 / 暂停 ---------- */
function ultResetOps(){
  const s=ultState; if(!s) return;
  s.saveArmed=false;s.pauseArmed=false;
  if(ultSaveBtn) ultSaveBtn.classList.remove('armed');
  if(ultPauseBtn) ultPauseBtn.classList.remove('armed');
}
function ultSaveAndExit(){
  const s=ultState;
  if(!s||!s.active) return;
  s.active=false;
  clearInterval(ultTick); ultTick=null;
  ultResetOps();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  ultWriteSave(s,'saved');   // v1.1.5：显式保存退出标记为可续档
  if(ultPausePanel) ultPausePanel.style.display='none'; // v2.2.7：暂停中退出时收起面板
  ultScreen.style.display='none';
  const cb=document.querySelector('.coin-badge'); if(cb) cb.style.display='';
  startScreen.style.display='flex';
  initStartDecor();renderCoins();ultRenderBest();
}
function ultApplyPause(force){
  const s=ultState;
  if(!s||!s.active||s.paused) return;
  AudioSys.sfx('click');
  s.pauseImmediate=!!force;
  s.paused=true;
  ultWriteSave(s,'paused');   // v1.1.5：暂停离场标记为可续档
  s.saveArmed=false;s.pauseArmed=false;
  if(ultSaveBtn) ultSaveBtn.classList.remove('armed');
  if(ultPauseBtn) ultPauseBtn.classList.remove('armed');
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  ultProblemEl.style.visibility='hidden';
  ultKeyboard.style.display='none';
  if(ultIceBtn) ultIceBtn.style.display='none';
  if(ultYellowBtn) ultYellowBtn.style.display='none';
  if(ultCloneBtn) ultCloneBtn.style.display='none';
  if(ultSaveBtn) ultSaveBtn.style.display='none';
  if(ultPauseBtn) ultPauseBtn.style.display='none';
  if(ultPausePanel) ultPausePanel.style.display='flex';
}
function ultResume(){
  const s=ultState; if(!s||!s.paused) return;
  AudioSys.sfx('click');
  s.paused=false;
  ultProblemEl.style.visibility='';
  ultKeyboard.style.display='';
  if(ultIceBtn) ultIceBtn.style.display='';
  if(ultSaveBtn) ultSaveBtn.style.display='none';   // v2.5.0：保存退出并入 ⏸️
  if(ultPauseBtn) ultPauseBtn.style.display='';
  if(ultYellowBtn) ultYellowBtn.style.display=ultHas(ultState,'autumn')?'':'none';
  if(ultYellowWrap) ultYellowWrap.style.display=ultHas(ultState,'autumn')?'flex':'none';
  if(ultCloneBtn) ultCloneBtn.style.display=ultHas(ultState,'clone')?'':'none';
  if(ultWinterFlash) ultWinterFlash.classList.remove('flash');
  if(ultPausePanel) ultPausePanel.style.display='none';
  // v2.5.0：立即暂停——同关同题，扣掉相当于答错 3 次的血（75）
  if(s.pauseImmediate && settings.pauseNow && !s.heroDead){
    s.hp=Math.max(0,s.hp-75);
    if(s.hp<=0&&!s.cloneAlive){ ultFinish(); return; }
    if(s.hp<=0){ s.heroDead=true; }
  }else{
    s.q=ultNewProblemDedup(s.stage);
  }
  s.pauseImmediate=false;
  s.input='';s.locked=false;
  ultWriteSave(s,'active');   // v1.1.5：继续后恢复"进行中"标记
  ultRender();
  startTime=Date.now();
}
function ultFinish(){
  const s=ultState;
  if(!s||!s.active) return;
  AudioSys.music('');                              // v2.5.0：挑战结束停音乐
  s.active=false;
  clearInterval(ultTick); ultTick=null;
  ultResetOps();
  if(typeof Guard!=='undefined') Guard.onGameEnd();
  const meta=ultLoad();
  const reached=s.stage;
  if(reached>meta.maxStage) meta.maxStage=reached;
  const gain=ultGrantRewards(reached,false);   // v2.0.0：正常结算保底1水晶
  meta.stage=0;
  meta.save=null;
  meta.lastPlayDay=ultDayKey();   // v1.2.0：结算消耗当日机会
  ultSave(meta);
  ultScreen.style.display='none';
  const cb=document.querySelector('.coin-badge'); if(cb) cb.style.display='';
  const ur=document.getElementById('ultResultScreen');
  document.getElementById('ultResultStage').textContent=reached;
  document.getElementById('ultResultBest').textContent='最高纪录：第 '+meta.maxStage+' 关';
  document.getElementById('ultResultReward').innerHTML=ICO_COIN+' +'+gain.coins+' · '+ICO_CRYSTAL+' +'+gain.crystals;
  document.getElementById('ultCooldown').textContent='明日凌晨 3:00 刷新挑战机会 · '+ultNextResetText();
  ur.style.display='flex';
  ultRenderBest();
}

/* ---------- 事件绑定 ---------- */
if(ultSaveBtn) ultSaveBtn.addEventListener('click',()=>{
  const s=ultState; if(!s||!s.active||s.paused) return;
  if(!s.saveArmed){ s.saveArmed=true; ultSaveBtn.classList.add('armed'); if(s.pauseArmed){s.pauseArmed=false;ultPauseBtn.classList.remove('armed');} showOpTip(ultSaveBtn,PAUSE_NOTE); } // v2.2.7：退出键冒气泡
  else { s.saveArmed=false; ultSaveBtn.classList.remove('armed'); }   // 变黄未生效再点 = 取消
});
if(ultPauseBtn) ultPauseBtn.addEventListener('click',()=>{
  const s=ultState; if(!s||!s.active||s.paused) return;
  if(settings.pauseNow){ ultApplyPause(true); return; }
  // v1.1.4：与保存退出一致——首点变黄待生效、再点取消；只在切下一题时才真正暂停
  if(!s.pauseArmed){ s.pauseArmed=true; ultPauseBtn.classList.add('armed'); if(s.saveArmed){s.saveArmed=false;ultSaveBtn.classList.remove('armed');} showOpTip(ultPauseBtn,PAUSE_NOTE); } // v2.2.7：暂停键冒气泡
  else { s.pauseArmed=false; ultPauseBtn.classList.remove('armed'); }
});
if(ultIceBtn) ultIceBtn.addEventListener('click',ultUseIce);
if(ultYellowBtn) ultYellowBtn.addEventListener('click',ultUseYellow);
const ultCloneBtn=document.getElementById('ultCloneBtn');
const ultCloneCount=document.getElementById('ultCloneCount');
const ultCloneFighter=document.getElementById('ultCloneFighter');
const ultCloneTimer=document.getElementById('ultCloneTimer');
/* v3.1.4：克隆体复制勇士 SVG 时给所有 id / url(#id) 加前缀，避免和本体重复。
   重复 id 会让本体的 url(#ultShield) 解析到隐藏克隆体里的渐变，导致盾牌金色填充消失。 */
function uniqueCloneSvgIDs(markup){
  const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  ids.forEach(id=>{
    markup=markup.split('id="'+id+'"').join('id="clone-'+id+'"');
    markup=markup.split('url(#'+id+')').join('url(#clone-'+id+')');
    markup=markup.split('url("#'+id+'")').join('url("#clone-'+id+'")');
    markup=markup.split("url('#"+id+"')").join("url('#clone-"+id+"')");
  });
  return markup;
}
if(ultCloneFighter){
  // 克隆体复用勇士的造型，降低透明度即可；渐变 id 必须去重
  const src=document.querySelector('#ultHeroFighter > svg');
  const box=document.getElementById('ultCloneSvg');
  if(src&&box) box.innerHTML=uniqueCloneSvgIDs(src.outerHTML);
}
/* v3.0.0：克隆体按勇士的实际渲染尺寸对齐——同尺寸、脚底齐平、偏右半身叠放 */
function layoutClone(){
  const host=document.getElementById('ultHeroFighter');
  const hero=host?host.querySelector(':scope > svg'):null;
  const cl=document.getElementById('ultCloneFighter');
  const wrap=document.getElementById('ultCloneSvg');
  if(!host||!hero||!cl||!wrap) return;
  const svg=wrap.querySelector('svg'); if(!svg) return;
  const hb=hero.getBoundingClientRect(), pb=host.getBoundingClientRect();
  if(!hb.width||!pb.width) return;
  const w=Math.round(hb.width), h=Math.round(hb.height);
  svg.style.width=w+'px'; svg.style.height=h+'px';
  cl.style.width=w+'px';
  const tm=document.getElementById('ultCloneTimer');
  const th=(tm&&tm.getBoundingClientRect().height)||16;
  cl.style.left=Math.round(hb.left-pb.left+w*0.42)+'px';
  cl.style.top=Math.round(hb.bottom-pb.top-th-1-h)+'px';
}
window.addEventListener('resize',()=>{ try{ layoutClone(); }catch(e){} });
if(ultCloneBtn) ultCloneBtn.addEventListener('click',()=>ultUseClone(false));
const ultResumeBtn=document.getElementById('ultResumeBtn');
if(ultResumeBtn) ultResumeBtn.addEventListener('click',ultResume);
const ultPauseQuitBtn=document.getElementById('ultPauseQuitBtn');
if(ultPauseQuitBtn) ultPauseQuitBtn.addEventListener('click',ultSaveAndExit); // v2.2.7：暂停中保存进度并退出
if(document.getElementById('modeUltimate')) document.getElementById('modeUltimate').addEventListener('click',()=>{
  const meta=ultLoad();
  // v1.2.0：有存档优先续玩（不占新机会）；无存档先确认"今日还有1次挑战机会"
  if(meta.save){
    const st=meta.save.stage;
    ultShowModal('发现未完成的挑战','上次停在第 '+st+' 关，进度已保存。继续吗？',[
      {label:'继续第 '+st+' 关',primary:true,fn:()=>ultStart(true)},
      {label:'重新开始（覆盖旧进度）',fn:()=>{ ultGrantRewards(st,true); ultStart(false); }},
      {label:'返回主页面',fn:()=>{}}   // v2.3.2：补取消键，可回主页面不消耗挑战次数
    ]);
  }
  else if(ultCanPlay()){
    ultShowModal('终极挑战','今日还有 1 次挑战机会，确认开始吗？',[
      {label:'开始挑战',primary:true,fn:()=>ultStart(false)},
      {label:'取消',fn:()=>{}}
    ]);
  }
  else ultToast('今日挑战机会已用完，'+ultNextResetText());
});
if(document.getElementById('ultResultBack')) document.getElementById('ultResultBack').addEventListener('click',()=>{
  document.getElementById('ultResultScreen').style.display='none';
  startScreen.style.display='flex';initStartDecor();renderCoins();ultRenderBest();
});
 ultRenderBest();

