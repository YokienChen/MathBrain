const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const orig=s;
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS: '+label);
  s=s.replace(a,b);
  console.log('ok', label);
}

/* 1. 出厂预设：音量 30/30/30、音调 0/0；新增 dv 标记用于一次性迁移 */
rep("const DEFAULT_SETTINGS={pauseNow:false,music:35,sfx:70,voice:60,font:100,model:100,bgmPitch:0,sfxPitch:10};",
    "const DEFAULT_SETTINGS={pauseNow:false,music:30,sfx:30,voice:30,font:100,model:100,bgmPitch:0,sfxPitch:0,dv:3};",
    '默认设置');

/* 2. 老存档一次性迁移到新预设（只动音频五项，字体/模型/暂停语义保留） */
rep("  s.sfxPitch=Number.isFinite(sp)?Math.max(-10,Math.min(10,Math.round(sp))):10;\n  return s;\n}",
    "  s.sfxPitch=Number.isFinite(sp)?Math.max(-10,Math.min(10,Math.round(sp))):0;\n"+
    "  // v2.5.3：出厂预设改版（30/30/30、音调 0/0），老存档只迁移一次，勿覆盖用户调过的字号/模型/暂停语义\n"+
    "  if(Number(s.dv)!==3){\n"+
    "    s.dv=3;\n"+
    "    ['music','sfx','voice','bgmPitch','sfxPitch'].forEach(k=>{ s[k]=DEFAULT_SETTINGS[k]; });\n"+
    "    _settingsMigrated=true;\n"+
    "  }\n"+
    "  return s;\n}",
    '预设迁移');

rep("function loadSettings(){", "let _settingsMigrated=false;\nfunction loadSettings(){", '迁移标记声明');

rep("let settings=loadSettings();",
    "let settings=loadSettings();\nif(_settingsMigrated) saveSettings();   // 迁移后立即落盘，避免每次启动重复判断",
    '迁移落盘');

/* 3. 整体 -7dB 校准：一次换算出系数，音量滑条仍显示 30 */
rep("const AudioSys={",
    "/* v2.5.3：出厂预设整体再压低 7dB（10^(-7/20)=0.4467）。滑条数值不变，只做引擎侧校准。 */\n"+
    "const GAIN_TRIM=Math.pow(10,-7/20);\n"+
    "const AudioSys={",
    'GAIN_TRIM 定义');

rep("    this.musicGain.gain.value=settings.music/100*0.60;\n"+
    "    this.sfxGain.gain.value=settings.sfx/100*0.85;\n"+
    "    this.voiceGain.gain.value=settings.voice/100*0.80;",
    "    this.musicGain.gain.value=settings.music/100*0.60*GAIN_TRIM;\n"+
    "    this.sfxGain.gain.value=settings.sfx/100*0.85*GAIN_TRIM;\n"+
    "    this.voiceGain.gain.value=settings.voice/100*0.80*GAIN_TRIM;",
    '三路增益乘校准系数');

/* 4. 音调映射对称化：0 = 原音高，±10 半音 */
rep("  sfxRate(extra){ const v=Number(settings.sfxPitch); const p=Number.isFinite(v)?v:10; return Math.pow(2,((p-10)*0.6+(extra||0))/12); },",
    "  // v2.5.3：0 档 = 素材原音高（素材本身已是 0.5 倍速保音高版），每档 1 个半音\n"+
    "  sfxRate(extra){ const v=Number(settings.sfxPitch); const p=Number.isFinite(v)?v:0; return Math.pow(2,(p+(extra||0))/12); },",
    '音效音调映射');

/* 5. 面板：音效音调默认显示 0，删除圈出的说明行 */
rep('<span class="set-val" id="setSfxPitchVal">+10</span>',
    '<span class="set-val" id="setSfxPitchVal">0</span>',
    '面板默认值');

rep('      <div style="font-size:.72rem;color:#aab;">音调按半音调节：音乐以原曲为 0，可 ±5；音效以原始音高为 +10，可往下调至 -10（约一个八度）。</div>\n',
    '',
    '删除说明行');

/* 6. 换音效素材为 0.5 倍速保音高版本 */
const b64=fs.readFileSync('.build/_audio_tool/out/sfx_slow.wav').toString('base64');
const sKey="sfx:'data:audio/wav;base64,";
const at=s.indexOf(sKey);
if(at<0) throw new Error('MISS sfx uri');
const end=s.indexOf("'", at+sKey.length);
s=s.slice(0,at)+sKey+b64+s.slice(end);
console.log('ok 音效素材替换 base64 长度', b64.length);

/* 7. 版本号同步 */
[['<!-- MathBrain v2.5.2 -->','<!-- MathBrain v2.5.3 -->'],
 ["const GAME_VERSION='2.5.2';","const GAME_VERSION='2.5.3';"],
 ["t('版本号 v2.5.2',GAME_VERSION==='2.5.2');","t('版本号 v2.5.3',GAME_VERSION==='2.5.3');"],
 ['<span style="font-size:.72rem;color:#9aa4d8;">v2.5.2</span>','<span style="font-size:.72rem;color:#9aa4d8;">v2.5.3</span>']
].forEach(([a,b])=>{
  if(!s.includes(a)){ console.log('WARN 版本点未命中:',a); return; }
  s=s.split(a).join(b);
});

fs.writeFileSync(p, s.replace(/\n/g,'\r\n'), 'utf8');
console.log('written', s.length);
