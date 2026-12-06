/* v2.5.1 修复验证：设置按钮无响应 / 秘境·终极无声与音色 / 窄屏加成竖排挤压 */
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
ok(html.includes('<!-- MathBrain v2.5.1 -->'),'HTML顶部v2.5.1');
ok(H.includes("const GAME_VERSION='2.5.1';"),'GAME_VERSION 2.5.1');
ok(H.includes("t('版本号 v2.5.1',GAME_VERSION==='2.5.1');"),'自检版本号');
ok(H.includes('>v2.5.1</span>'),'控制台标题版本');
ok(/versionCode\s+59/.test(gradle),'Gradle versionCode 59');
ok(/versionName\s+"2\.5\.1"/.test(gradle),'Gradle versionName 2.5.1');
ok(bridge.includes('return "2.5.1";'),'Bridge 版本');
ok(mcp.includes("version: '2.5.1'"),'MCP 版本');

/* 1. 设置按钮：面板 DOM 在脚本之后，必须等文档就绪再绑定 */
ok(H.includes('function initSettingsUI(){'),'设置初始化函数存在');
ok(H.includes("const modal=document.getElementById('settingsModal'), btn=document.getElementById('settingsBtn');"),'设置面板与按钮定位');
ok(H.includes("if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initSettingsUI);"),'文档加载中时延后初始化');
ok(H.includes('else initSettingsUI();'),'文档已就绪时立即初始化');
ok(H.includes("btn.addEventListener('click',()=>{ AudioSys.ensure(); sync(); modal.style.display='flex'; });"),'设置按钮点击打开面板并解锁音频');
ok(H.includes('id="settingsModal"'),'设置面板存在');

/* 2. 音频：音区上移 + 音色柔化，去掉猎奇低频 */
ok(H.includes('const AudioSys={'),'音频引擎存在');
ok(H.includes("comp.threshold.value=-16;"),'总线压缩阈值 -16dB 防爆音');
ok(H.includes('playNote(freq,t,dur,type,gain){'),'柔化音符函数');
ok(H.includes("o2.type='sine'; o2.frequency.value=freq*2; g2.gain.value=0.22;"),'二次谐波只加 22% 提亮');
ok(H.includes("lp.type='lowpass'; lp.frequency.value=1900;"),'旋律低通 1900Hz 去锯齿');
ok(H.includes("secret: {m:[659,784,880,784,659,587,659,784], b:[220,220,262,262], w:'triangle', ms:520}"),'秘境旋律移到 659~880Hz');
ok(H.includes("ult:    {m:[392,466,523,466,392,349,392,523], b:[196,196,175,175], w:'triangle', ms:470}"),'终极旋律移到 349~523Hz');
ok(!H.includes('147,175,196')&&!H.includes('131,147'),'不再有 147/311Hz 极低频旋律');
ok(H.includes("this.musicGain.gain.value=settings.music/100*0.55;"),'音乐音量基准 0.55');
ok(H.includes('sfxTone(freq,dur,gain,t,type,slide){'),'音效统一走柔化音色');
ok(H.includes('dialDelay')||H.includes('echoSend'),'保留短延时空间感');

/* 3. 加成信息整行横排（秘境 / 终极） */
ok(H.includes('.combat{flex-wrap:wrap;align-items:flex-end;}'),'秘境战斗行允许换行');
ok(H.includes('flex:0 0 100%;order:9;width:100%;min-width:0;'),'加成信息独占整行');
ok(H.includes('flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;'),'加成信息横排居中');
ok(H.includes('.combat-mid .secret-bonus,.combat-mid .passive{font-size:.72rem;margin:0;white-space:nowrap;}'),'秘境加成 0.72rem 单行');
ok(H.includes('.ult-mid .ult-bonus-text{font-size:.74rem;white-space:nowrap;overflow-wrap:normal;margin:0;}'),'终极加成 0.74rem 单行');
ok(H.includes('display:flex;align-items:flex-end;justify-content:space-between;gap:4px;flex-wrap:wrap;'),'终极战斗行允许换行');
ok(!H.includes('🛡 +0%<br>'),'盾/刀默认值不再换行');
ok(H.includes("sec.bonus.innerHTML='🛡 +'+lines.bonus.hp+'%　🗡 +'+lines.bonus.dmg+'%';"),'盾/刀实测值同一行');
ok(H.includes('.combat-mid{gap:1px 9px;padding:3px 0 0;}'),'窄屏收紧间距');
ok(H.includes('.combat-mid .secret-bonus,.combat-mid .passive{font-size:.64rem;}'),'窄屏字号 0.64rem');

/* 4. 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('MathBrain v2.5.1'),name+'版本号');
  ok(src.includes('const AudioSys={'),name+'含音频引擎');
  ok(src.includes("if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initSettingsUI);"),name+'设置延后初始化');
  ok(src.includes('flex:0 0 100%;order:9;width:100%;min-width:0;'),name+'加成整行横排');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');

console.log('\n=== v2.5.1 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
