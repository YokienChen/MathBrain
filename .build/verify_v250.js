/* v2.5.0 体验优化 15 项 静态验证 */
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
ok(html.includes('<!-- MathBrain v2.5.1 -->'),'HTML顶部v2.5.0');
ok(H.includes("const GAME_VERSION='2.5.1';"),'GAME_VERSION');
ok(H.includes("t('版本号 v2.5.1',GAME_VERSION==='2.5.1');"),'自检版本号');
ok(H.includes('>v2.5.1</span>'),'控制台标题版本');
ok(/versionCode\s+59/.test(gradle),'Gradle versionCode59');
ok(/versionName\s+"2\.5\.1"/.test(gradle),'Gradle versionName2.5.0');
ok(bridge.includes('return "2.5.1";'),'Bridge版本');
ok(mcp.includes("version: '2.5.1'"),'MCP版本');

/* 1. 一元方程 41-50 缓冲 */
ok(H.includes("if(s<=50) return {kind:'quadBuffer'};"),'41-50 走 kx² 缓冲');
ok(H.includes("const k=getRandomInt(1,4);"),'缓冲 k 为1~4');
ok(H.includes('const m=k*x*x;'),'缓冲 m=kx² 保证整数解');
ok(H.includes('coeffs=[BigInt(-m),0n,BigInt(k)];'),'缓冲多项式系数');
ok(H.includes('roots=[-Math.abs(x),Math.abs(x)].sort((a,b)=>a-b);'),'缓冲双根 ±x');
ok(H.includes('const boxCount=eqQuadBuf?Math.max(2,n):n;'),'缓冲题两个答题框');
ok(H.includes("currentProblem=(eqQuadBuf.k===1?'':eqQuadBuf.k)+'x² = '+eqQuadBuf.m;"),'kx²=m 题面');

/* 2. 二次 51-55 系数 ±6 */
ok(H.includes('if(s<=55) return {n:n, p2:1,   p1:0,   p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:6,   root:5};'),'51-55 系数上限6');
ok(H.includes('if(s<=60) return {n:n, p2:1,   p1:0,   p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:10,  root:5};'),'56-60 保留原上限10');

/* 3. 方程简单档删除 + 普通压缩 */
ok(H.includes("const easyOpt=document.querySelector('#diffOptions .diff-option[data-diff=\"easy\"]');"),'定位简单难度选项');
ok(H.includes('if(easyOpt) easyOpt.style.display=eqLike?\'none\':\'\';'),'方程模式隐藏简单档');
ok(H.includes("if(eqLike && pickedDifficulty==='easy') diffPick('normal');"),'切到方程时重置简单选择');
ok(H.includes('function eqSysContentFromDisplay(stage){'),'方程专用内容关映射');
ok(H.includes('if(s<=60) return Math.max(1,Math.ceil(s*2/3));'),'显示1-60 映射内容1-40');
ok(H.includes('return 40+Math.ceil((s-60)/3);'),'61起顺位前移');
ok(H.includes("(currentMode==='eq'||currentMode==='sys')?eqSysContentFromDisplay(ws):contentFromDisplay(ws)"),'出题接入压缩映射');

/* 4. 禁止连续同题 */
ok(H.includes('function generateProblemRaw()'),'原出题函数改名');
ok(H.includes('let lastProblemText=null;'),'记录上一题题干');
ok(H.includes('if(!dedupe||currentProblem!==lastProblemText||i===23) break;'),'普通/困难去重重试');
ok(H.includes("const dedupe=(currentDifficulty==='hard'||currentDifficulty==='normal');"),'仅普通/困难去重');
ok(H.includes('s.qPrevText=q.text;'),'秘境题干去重');
ok(H.includes('function ultNewProblemDedup(stage){'),'终极题干去重');

/* 5. 无解题首项系数1 */
ok(H.includes('const A=1n;'),'无解二次方程首项系数强制1');
ok(H.includes('无解题最高次项系数一律为 1'),'无解规则注释');

/* 6. 终极炸弹与飞刀 */
ok(H.includes("secretThrow('ultHeroFighter','ultCrabFighter','💣',null,'#ffd54f');"),'终极答对扔炸弹');
ok(H.includes("secretThrow('ultCrabFighter','ultHeroFighter','🔪',null,'#ff6b6b');"),'终极答错挨刀');
ok(H.includes('id="ultHeroFighter"'),'勇士特效目标');
ok(H.includes('id="ultCrabFighter"'),'螃蟹特效目标');
ok(H.includes('if(dmg!==null && dmg!==undefined){'),'无数值特效不显示 -0');

/* 7. 模型缩小与标题/按钮自适应 */
ok(H.includes('width:calc(68px * var(--model-user));height:calc(79px * var(--model-user));'),'秘境模型默认面积减半');
ok(H.includes('width:calc(62px * var(--model-user));height:calc(71px * var(--model-user));'),'终极勇士模型默认面积减半');
ok(H.includes('.sb-title,.ult-title,.game-header .stage{white-space:nowrap;'),'标题强制单行');
ok(H.includes('.secret-back,.ult-op-btn,.pause-btn,.quit-btn,.settings-btn{font-size:clamp('),'按钮随设备尺寸');
ok(H.includes('id="pauseBtn"')&&H.includes('>⏸️</button>'),'暂停键只有 ⏸️');
ok(!H.includes('<button class="pause-btn" id="pauseBtn">⏸ 暂停</button>'),'暂停键删除暂停二字');

/* 8. 螃蟹每10关台词 */
ok(H.includes('const ULT_CRAB_LINES=['),'螃蟹台词表');
ok(H.includes('if(s.stage%10===0) ultCrabTalk();'),'每10关触发');
ok(H.includes('id="crabBubble"'),'螃蟹气泡元素');
ok(H.includes("AudioSys.voice('crab');"),'螃蟹语音');
ok(!/杀|砍|死|打/.test(H.slice(H.indexOf('const ULT_CRAB_LINES=['),H.indexOf('const ULT_CRAB_LINES=[')+700)),'台词无攻击性敏感词');

/* 9. 设置按钮 */
ok(H.includes('id="settingsBtn"'),'主页设置按钮');
ok(H.includes('id="settingsModal"'),'设置面板');
ok(H.includes('id="setPauseNow"'),'暂停立即生效开关');
ok(H.includes('id="setMusicVol"')&&H.includes('id="setSfxVol"')&&H.includes('id="setVoiceVol"'),'三类音量控件');
ok(H.includes('id="setFontScale"')&&H.includes('id="setModelScale"'),'字体与模型倍率控件');
ok(H.includes('min="30" max="300"'),'倍率范围0.30~3.00');

/* 10. 立即暂停掉血 */
ok(H.includes('const SETTINGS_KEY=\'mathbrain_settings_v1\''),'设置持久化键');
ok(H.includes('const pct=Math.min(25,0.125*currentStage);'),'一般模式0.125k%封顶25');
ok(H.includes('life=Math.max(MAX_LIFE*0.01,pauseLifeBefore-MAX_LIFE*pct/100);'),'一般模式保底1%');
ok(H.includes('if(beforePct>=1){'),'不足1%不掉血');
ok(H.includes('s.hp=Math.max(0,s.hp-75);'),'终极暂停=错3次(75)');
ok(H.includes('s.playerHP=Math.max(10,s.pauseLifeBefore-250);'),'秘境暂停掉25%保底1%');
ok(H.includes('if(!keepProblem) generateProblem();'),'立即暂停保持同一题');

/* 11. 音频 */
ok(H.includes('const AudioSys={'),'音频引擎');
ok(H.includes('const cfg={'),'各模式音阶表（v2.5.1 新引擎）');
ok(H.includes("calc:   {m:[523,659,784,659,587,784,659,523]"),'心算音乐（音区上移）');
ok(H.includes("ult:    {m:[392,466,523,466,392,349,392,523]"),'终极音乐（去掉 147Hz 极低频）');
ok(H.includes("if(name==='star')"),'星光音效');
ok(H.includes("else if(name==='knife')"),'飞刀音效');
ok(H.includes("else if(name==='bomb')"),'炸弹音效');
ok(H.includes("if(name==='cat'){"),'猫咪语音');
ok(H.includes('AudioSys.sfx(\'star\')'),'星光触发');
ok(H.includes('AudioSys.sfx(\'knife\')'),'挨刀触发');
ok(H.includes('AudioSys.sfx(\'bomb\')'),'炸弹触发');
ok(H.includes('AudioSys.music(currentMode)'),'一般模式音乐接入');
ok(H.includes("AudioSys.music('secret')"),'秘境音乐接入');
ok(H.includes("AudioSys.music('ult')"),'终极音乐接入');

/* 12. 字体与模型倍率 */
ok(H.includes('function applyDisplaySettings(){'),'显示设置应用函数');
ok(H.includes('document.documentElement.style.fontSize='),'全局字体缩放');
ok(H.includes("document.documentElement.style.setProperty('--model-user'"),'模型倍率变量');
ok(H.includes("settings[a[1]]=Number(e.target.value);"),'设置滑杆实时生效');

/* 13. 简单金币 */
ok(H.includes('coinRate:0.25'),'简单金币倍率0.25');

/* 14. 暂停退出合并 */
ok(H.includes('pauseTapCount>=5'),'连点5下');
ok(H.includes("!settings.pauseNow && currentMode!=='ult'"),'立即暂停/终极不启用快速退出');
ok(H.includes('if(pauseQuitBtn) pauseQuitBtn.addEventListener(\'click\',performQuit);'),'一般暂停菜单含退出');
ok(H.includes('if(secretPauseQuitBtn) secretPauseQuitBtn.addEventListener(\'click\',secretExit);'),'秘境暂停菜单含退出');
ok(H.includes('if(ultPauseQuitBtn) ultPauseQuitBtn.addEventListener(\'click\',ultSaveAndExit);'),'终极暂停菜单含保存退出');
ok(H.includes("quitBtn.style.display='none';   // v2.5.0：退出并入 ⏸️ 键"),'独立退出键隐藏');

/* 15. 题干下移与加成居中 */
ok(H.includes('class="secret-lower"'),'秘境题干区下移');
ok(H.includes('class="ult-lower"'),'终极题干区下移');
ok(H.includes('id="secretAllyBonus"')&&H.includes('id="secretCatBonus"'),'秘境中间显示我方/猫猫加成');
ok(H.includes('id="ultAllyBonus"')&&H.includes('id="ultCatReduction"'),'终极中间显示我方/猫猫加成');
ok(H.includes('.combat-mid .secret-bonus,.ult-mid .ult-bonus-text'),'中间加成样式');

/* 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('MathBrain v2.5.1'),name+'版本号');
  ok(src.includes('id="settingsBtn"'),name+'含设置按钮');
  ok(src.includes('const AudioSys={'),name+'含音频引擎');
  ok(src.includes("if(s<=50) return {kind:'quadBuffer'};"),name+'含缓冲题规则');
  ok(src.includes('id="crabBubble"'),name+'含螃蟹气泡');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');
ok(debug.includes('<option value="sys">方程组</option>'),'调试版控制台含方程组选项');

console.log('\n=== v2.5.0 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
