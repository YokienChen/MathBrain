/* ================= v2.5.0 设置（暂停语义 / 音量 / 字体 / 模型倍率） ================= */
const SETTINGS_KEY='mathbrain_settings_v1';
const DEFAULT_SETTINGS={pauseNow:true,rankProtect:true,fx:2,music:30,sfx:30,voice:30,font:100,model:100,bgmPitch:0,sfxPitch:0,dv:3,username:'玩家'};
let _settingsMigrated=false;
function loadSettings(){
  let o={};
  try{
    let raw=null;
    if(window.AndroidStore&&window.AndroidStore.getHistory) raw=window.AndroidStore.getHistory(SETTINGS_KEY);
    if(!raw) raw=localStorage.getItem(SETTINGS_KEY);
    if(raw) o=JSON.parse(raw)||{};
  }catch(e){}
  const s=Object.assign({},DEFAULT_SETTINGS,o);
  s.pauseNow=!!s.pauseNow;
  s.rankProtect=s.rankProtect!==false;
  s.fx=(s.fx===0||s.fx===1)?s.fx:2;   // v4.3.0：动效强度默认全开   // v4.1.0：段位保护默认开启
  s.username=String(s.username==null?'玩家':s.username).replace(/[<>]/g,'').trim().slice(0,12)||'玩家';
  ['music','sfx','voice','font','model'].forEach(k=>{ s[k]=Math.max(k==='font'||k==='model'?45:0,Math.min(k==='font'||k==='model'?175:100,Number(s[k])||0)); });
  // v2.5.2：音调档位是个位数，0 也是合法值，不能走 ||0 兜底
  const bp=Number(s.bgmPitch), sp=Number(s.sfxPitch);
  s.bgmPitch=Number.isFinite(bp)?Math.max(-5,Math.min(5,Math.round(bp))):0;
  s.sfxPitch=Number.isFinite(sp)?Math.max(-10,Math.min(10,Math.round(sp))):0;
  // v2.5.3：出厂预设改版（30/30/30、音调 0/0），老存档只迁移一次，勿覆盖用户调过的字号/模型/暂停语义
  // 注意：判断必须看原始存档 o，DEFAULT_SETTINGS 自带 dv:3，用 s.dv 永远命中
  if(Number(o.dv)!==3){
    s.dv=3;
    ['music','sfx','voice','bgmPitch','sfxPitch'].forEach(k=>{ s[k]=DEFAULT_SETTINGS[k]; });
    _settingsMigrated=true;
  }
  return s;
}
let settings=loadSettings();
if(_settingsMigrated) saveSettings();   // 迁移后立即落盘，避免每次启动重复判断
function saveSettings(){
  try{ const s=JSON.stringify(settings); if(window.AndroidStore&&window.AndroidStore.setHistory) window.AndroidStore.setHistory(SETTINGS_KEY,s); localStorage.setItem(SETTINGS_KEY,s); }catch(e){}
}
function applyDisplaySettings(){
  const base=(window.innerWidth<=560?15:16);
  document.documentElement.style.fontSize=(base*settings.font/100)+'px';
  document.documentElement.style.setProperty('--model-user',String(settings.model/100));
}
applyDisplaySettings();

