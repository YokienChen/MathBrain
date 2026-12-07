/* v3.1.0 静态验证：出厂预设改版 + 整体 -7dB + 音效 0.5 倍速保音高 + 删除音调说明行 + 秘境/终极 UI 回到 v2.5.0 */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;} else {fail++;console.log('FAIL:',m);} }
const html=fs.readFileSync(root+'/数学_升级版.html','utf8');
const H=html.replace(/\r/g,'');
const gradle=fs.readFileSync(root+'/.build/app/app/build.gradle','utf8');
const bridge=fs.readFileSync(root+'/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'/.build/mcp/server.js','utf8');
const release=fs.readFileSync(root+'/.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'/.build/app/app/src/debug/assets/index.html','utf8');

/* 1. 版本 */
ok(html.includes('<!-- MathBrain v3.1.0 -->'),'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='3.1.0';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.0',GAME_VERSION==='3.1.0');"),'自检版本断言');
ok(H.includes('>v3.1.0</span>'),'调试台标题版本');
ok(/versionCode\s+65/.test(gradle),'Gradle versionCode 62');
ok(/versionName\s+"3\.1\.0"/.test(gradle),'Gradle versionName 3.1.0');
ok(bridge.includes('return "3.1.0";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.0'"),'MCP 版本');

/* 2. 出厂预设 = 截图里的那一套 */
ok(H.includes("const DEFAULT_SETTINGS={pauseNow:false,music:30,sfx:30,voice:30,font:100,model:100,bgmPitch:0,sfxPitch:0,dv:3,username:'玩家'};"),'出厂预设 30/30/30 + 音调 0/0 + dv3 + 昵称');
ok(H.includes("el('setSfxPitchVal').textContent=(settings.sfxPitch>0?'+':'')+settings.sfxPitch;"),'音效音调显示 0（非 +10）');
ok(H.includes('<span class="set-val" id="setSfxPitchVal">0</span>'),'面板静态默认值 0');

/* 3. 老存档一次性迁移 */
ok(H.includes('if(Number(o.dv)!==3){'),'迁移判断看原始存档 o（不是 s）');
ok(H.includes("['music','sfx','voice','bgmPitch','sfxPitch'].forEach(k=>{ s[k]=DEFAULT_SETTINGS[k]; });"),'只迁移音频五项');
ok(H.includes('if(_settingsMigrated) saveSettings();'),'迁移后落盘');
ok(!H.includes('if(Number(s.dv)!==3){'),'没有残留的错误判断');

/* 4. 整体 -7dB */
ok(H.includes('const GAIN_TRIM=Math.pow(10,-7/20);'),'-7dB 校准系数');
ok((H.match(/\*GAIN_TRIM;/g)||[]).length===3,'音乐/音效/语音三路都乘校准');
ok(H.includes('this.musicGain.gain.value=settings.music/100*0.60*GAIN_TRIM;'),'音乐通道');
ok(H.includes('this.sfxGain.gain.value=settings.sfx/100*0.85*GAIN_TRIM;'),'音效通道');
ok(H.includes('this.voiceGain.gain.value=settings.sfx/100*0.80*GAIN_TRIM;'),'语音通道并入音效音量');

/* 5. 音效素材 = 0.5 倍速、音高不变 */
const sfxWav=fs.readFileSync(root+'/.build/_audio_tool/out/sfx_slow.wav');
function wavInfo(b){
  let off=12,dsz=0,sr=0,doff=0;
  while(off<b.length-8){
    const id=b.toString('latin1',off,off+4), sz=b.readUInt32LE(off+4);
    if(id==='fmt ') sr=b.readUInt32LE(off+12);
    if(id==='data'){ doff=off+8; dsz=sz; break; }
    off+=8+sz+(sz%2);
  }
  return {sec:dsz/2/sr, peak:0, sr};
}
const wi=wavInfo(sfxWav);
ok(Math.abs(wi.sec-0.2016)<0.004,'素材时长 0.2016s（原 0.1008s 的 2 倍）');
ok(sfxWav.length>12000&&sfxWav.length<16000,'素材约 13KB（WAV 未压缩）');
const b64=sfxWav.toString('base64');
ok(H.includes("sfx:'data:audio/wav;base64,"+b64),'页面内嵌的就是这份 0.5 倍速素材');

/* 6. 音调映射对称：0 = 原音高 */
ok(H.includes('const p=Number.isFinite(v)?v:0; return Math.pow(2,(p+(extra||0))/12);'),'音效 0 档 = 原音高，每档 1 半音');
ok(!H.includes('(p-10)*0.6'),'旧的非对称 0.6 半音映射已移除');
ok(H.includes("s.sfxPitch=Number.isFinite(sp)?Math.max(-10,Math.min(10,Math.round(sp))):0;"),'音效音调夹在 -10~+10');
ok(H.includes('id="setSfxPitch" min="-10" max="10" step="1"'),'滑条范围 -10~+10');

/* 7. 删掉音调说明行 */
ok(!H.includes('音调按半音调节'),'说明行已删除');
ok(!H.includes('音乐以原曲为 0，可 ±5'),'说明行后半段已删除');

/* 8. 秘境 / 终极 UI 回到 v2.5.0 */
ok(H.includes('id="secretAllyBonus">我方加成：+0%<'),'秘境我方加成文案');
ok(H.includes('id="secretCatBonus">🐈 猫猫加成：+0%<'),'秘境猫猫加成文案');
ok(H.includes('id="secretBonus">敌方加成：🛡+0%　🗡+0%<'),'秘境敌方加成文案');
ok(H.includes('.combat-mid{\n  flex:1;display:flex;flex-direction:column;'),'秘境加成回到中列竖排');
ok(!H.includes('.combat{flex-wrap:wrap;align-items:flex-end;}'),'秘境基础样式不再强制换行');
ok(H.includes('.ult-mid{flex:1 1 0;display:flex;flex-direction:column;'),'终极加成回到中列竖排');
ok(H.includes('@media(max-width:400px){'),'≤400px 兜底媒体查询');
ok(H.includes('.combat-mid,.ult-mid{\n    flex:0 0 100%;order:9;'),'窄屏整行横排');
ok(H.includes("sec.passive.textContent='🔥 炽热烈焰：-'+effDps.toFixed(1)+' / 秒';"),'被动技恢复带标签');
ok(!H.includes("sec.bonus.innerHTML='🛡 +'"),'敌方加成不再用 innerHTML 短文本');

/* 9. 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('MathBrain v3.1.0'),name+'版本号');
  ok(src.includes('GAIN_TRIM'),name+'含 -7dB 校准');
  ok(src.includes("sfx:'data:audio/wav;base64,"+b64.slice(0,60)),name+'含 0.5 倍速音效素材');
  ok(!src.includes('音调按半音调节'),name+'已删说明行');
  ok(src.includes('id="secretAllyBonus">我方加成：+0%<'),name+'秘境文案已回退');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');

console.log('\n=== v3.1.0 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
