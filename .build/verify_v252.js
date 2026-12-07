/* v3.0.1 静态验证：真实 BGM + 统一音效 + 音调调节 + 炸弹轰鸣 */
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

/* 版本 */
ok(html.includes('<!-- MathBrain v3.0.1 -->'),'HTML顶部v3.0.1');
ok(H.includes("const GAME_VERSION='3.0.1';"),'GAME_VERSION 3.0.1');
ok(H.includes("t('版本号 v3.0.1',GAME_VERSION==='3.0.1');"),'自检版本号');
ok(H.includes('>v3.0.1</span>'),'控制台标题版本');
ok(/versionCode\s+63/.test(gradle),'Gradle versionCode63');
ok(/versionName\s+"3\.0\.1"/.test(gradle),'Gradle versionName3.0.1');
ok(bridge.includes('return "3.0.1";'),'Bridge 版本');
ok(mcp.includes("version: '3.0.1'"),'MCP 版本');

/* 素材内嵌 */
ok(H.includes("const AUDIO_SRC={bgm:'data:audio/mpeg;base64,"),'BGM 以 base64 内嵌');
ok(H.includes("sfx:'data:audio/wav;base64,"),'音效以 base64 内嵌');
ok(H.includes('function audioB64ToBuffer(uri){'),'base64 → ArrayBuffer');
ok(H.includes('decodeAudioData'),'走 decodeAudioData 解码');
ok(html.length>1.5*1024*1024&&html.length<3*1024*1024,'单文件体积在 1.5~3MB（压缩后）');
ok(!H.includes('sfxTone(freq,dur,gain,t,type,slide){'),'旧合成音效已移除');
ok(!H.includes('const scales={'),'旧音阶表已移除');
ok(!H.includes('playNote(freq,t,dur,type,gain){'),'旧合成旋律已移除');

/* BGM 播放 */
ok(H.includes('startBgm(){'),'BGM 启动函数');
ok(H.includes('stopBgm(){'),'BGM 停止函数');
ok(H.includes('s.loop=true'),'BGM 循环');
ok(H.includes("s.connect(this.musicGain)"),'BGM 走音乐通道');
ok(H.includes('music(mode){'),'music 接口保留');
ok(H.includes('else if(this.mode&&!this.bgmNode){ this.startBgm(); }'),'音量从 0 调回会补启动');
ok(H.includes('AudioSys.music(currentMode)'),'一般模式接入 BGM');
ok(H.includes("AudioSys.music('secret')"),'秘境接入 BGM');
ok(H.includes("AudioSys.music('ult')"),'终极接入 BGM');
ok(H.includes("AudioSys.music('')"),'回主菜单/结束停 BGM');

/* 音效 */
ok(H.includes("if(name==='star')"),'答对音效');
ok(H.includes("else if(name==='knife')"),'挨刀音效');
ok(H.includes("else if(name==='wrong')"),'答错音效');
ok(H.includes("else if(name==='bomb')"),'炸弹音效');
ok(H.includes('boom(rate){'),'炸弹额外低频轰鸣（v3.0.1 起带音调参数）');
ok(H.includes('o.frequency.setValueAtTime(112*r,t)')&&H.includes('exponentialRampToValueAtTime(36*r,t+0.42)'),'轰鸣 112→36Hz 下沉（随音调缩放）');
ok(H.includes('this.sampleSfx(-6,0.35); this.boom(this.sfxRate(0));'),'炸弹 = 音效 + 轰鸣（同吃音调）');
ok(H.includes('voice(kind){'),'猫咪/螃蟹语音入口');
ok(H.includes('this.sampleSfx(4,0.50,this.voiceGain,0);'),'猫咪语音走同一音效素材 + 统一音调');

/* 音调 */
ok(H.includes('bgmPitch:0,sfxPitch:0,dv:3'),'默认音调：音乐 0 / 音效 0（v3.0.1 新预设）');
ok(H.includes('return Math.pow(2,(Number.isFinite(v)?v:0)/12);'),'BGM 半音换算');
ok(H.includes('const p=Number.isFinite(v)?v:0; return Math.pow(2,(p+(extra||0))/12);'),'音效半音换算（0 档 = 原音高，每档 1 半音）');
ok(H.includes('s.bgmPitch=Number.isFinite(bp)?Math.max(-5,Math.min(5,Math.round(bp))):0;'),'音乐音调夹在 -5~+5');
ok(H.includes('s.sfxPitch=Number.isFinite(sp)?Math.max(-10,Math.min(10,Math.round(sp))):0;'),'音效音调夹在 -10~+10');
ok(H.includes('applyPitch(){'),'改音调可实时生效');
ok(H.includes('id="setMusicPitch" min="-5" max="5" step="1"'),'面板音乐音调滑条');
ok(H.includes('id="setSfxPitch" min="-10" max="10" step="1"'),'面板音效音调滑条');
ok(H.includes("el('setSfxPitch').addEventListener('change',()=>{ if(settings.sfx>0) AudioSys.sfx('star'); });"),'音效音调松手试听');

/* 暂停音效 */
ok(H.includes("AudioSys.sfx('click');            // v2.5.2：暂停音效"),'一般模式暂停音效');
ok(H.includes("AudioSys.sfx('click');            // v2.5.2：继续音效"),'一般模式继续音效');
ok((H.match(/AudioSys\.sfx\('click'\);/g)||[]).length>=6,'暂停/继续共 6 处音效');

/* 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('MathBrain v3.0.1'),name+'版本号');
  ok(src.includes("const AUDIO_SRC={bgm:'data:audio/mpeg;base64,"),name+'含内嵌 BGM');
  ok(src.includes('bgmRate(){'),name+'含音调换算');
  ok(src.includes('id="setSfxPitch"'),name+'含音效音调滑条');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');

console.log('\n=== v3.0.1 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
