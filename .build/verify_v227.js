/* v2.2.7 暂停气泡 / 暂停期退出 / 自动答题间隔 静态验证 */
const fs=require('fs');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'.build/mcp/server.js','utf8');
const release=fs.readFileSync(root+'.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'.build/app/app/src/debug/assets/index.html','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
function count(s,sub){ let n=0,i=0; while((i=s.indexOf(sub,i))>=0){n++;i+=sub.length;} return n; }

/* 版本号 */
ok(html.includes('<!-- MathBrain v3.0.1 -->'),'HTML顶部v2.5.0');
ok(html.includes("const GAME_VERSION='3.0.1'"),'GAME_VERSION 2.5.0');
ok(html.includes("t('版本号 v3.0.1',GAME_VERSION==='3.0.1')"),'自检版本号');
ok(html.includes('>v3.0.1</span>'),'控制台标题版本号');
ok(/versionCode\s+63/.test(gradle),'Gradle versionCode63');
ok(/versionName\s+"3\.0\.1"/.test(gradle),'Gradle versionName3.0.1');
ok(java.includes('return "3.0.1";'),'Bridge version2.5.0');
ok(mcp.includes("version: '3.0.1'"),'MCP serverInfo 版本');

/* 双版本：暂停提示气泡 */
ok(html.includes("const PAUSE_NOTE='做完这题后再休息吧~'"),'暂停提示文案');
ok(html.includes('.cat-bubble.pause-note{color:#1976d2'),'一般模式蓝字样式');
ok(html.includes("showCatBubble(PAUSE_NOTE,'pause-note')"),'一般模式点暂停冒猫咪气泡');
ok(html.includes('function showCatBubble(text,cls)'),'气泡函数支持样式参数');
ok(html.includes("catBubble.className='cat-bubble show'+(cls?' '+cls:'')"),'气泡样式切换实现');
ok(html.includes('.op-tip{'),'按钮气泡样式');
ok(html.includes('.op-tip.below{'),'气泡向下翻转样式');
ok(html.includes('--tip-x'),'气泡箭头跟随按钮');
ok(html.includes('function showOpTip(btn,text)'),'按钮气泡函数');
ok(html.includes("tip.id='opTip'"),'按钮气泡动态节点');
ok(html.includes('showOpTip(ultPauseBtn,PAUSE_NOTE)'),'挑战暂停键冒气泡');
ok(html.includes('showOpTip(ultSaveBtn,PAUSE_NOTE)'),'挑战保存退出键冒气泡');
ok(html.includes('showOpTip(sec.pauseBtn,PAUSE_NOTE)'),'秘境暂停键冒气泡');
ok(html.includes('function hideOpTip()')&&html.includes('hideOpTip();'),'秘境退出后不再冒「做完这题再休息」');

/* 双版本：暂停期间退出 */
['pauseQuitBtn','secretPauseBtn','secretPausePanel','secretResumeBtn','secretPauseQuitBtn','ultPauseQuitBtn']
  .forEach(id=>ok(html.includes('id="'+id+'"'),'DOM#'+id));
ok(html.includes("pauseQuitBtn.addEventListener('click',performQuit)"),'一般模式暂停中退出');
ok(html.includes("ultPauseQuitBtn.addEventListener('click',ultSaveAndExit)"),'挑战暂停中保存退出');
ok(html.includes("secretPauseQuitBtn.addEventListener('click',secretExit)"),'秘境暂停中退出');
ok(html.includes("ultWriteSave(s,'saved')"),'挑战退出保存进度');
ok(html.includes('if(ultPausePanel) ultPausePanel.style.display=\'none\''),'挑战暂停面板收起');
['function secretApplyPause(','function secretResume(','function secretExit(']
  .forEach(s=>ok(html.includes(s),'秘境暂停函数 '+s));
ok(html.includes('if(s.pauseArmed && s.idx>0){ secretApplyPause(); return; }'),'秘境切下一题才暂停');
ok(html.includes("if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不接受输入"),'秘境暂停禁输入');
ok(html.includes("if(!s||!s.active||s.locked||s.paused||!s.input) return;"),'秘境暂停禁提交');
ok(html.includes("if(!s||!s.active||s.paused) return; // v2.2.7：暂停期间停止灼烧"),'秘境暂停停灼烧');
ok(html.includes("if(!s||!s.active||s.locked||s.paused) return; // v2.2.7：暂停时不响应键盘"),'秘境暂停禁键盘');
ok(html.includes('secretState.active&&!secretState.paused'),'Guard 暂停态不算战斗');
ok(html.includes('if(secretState.paused) return;'),'Guard 暂停不判死亡');
ok(html.includes("if(s.paused) return;                                   // v2.2.7：暂停期间不补扣"),'Guard 暂停不补扣');
ok(html.includes('if(sec.pausePanel) sec.pausePanel.style.display=\'none\''),'秘境重开复位暂停面板');

/* 调试台：秘境/挑战答题间隔 */
ok(html.includes('let dbgBattleDelay=0'),'答题间隔变量');
ok(html.includes('function dbgSetBattleDelay(ms)'),'答题间隔 API 实现');
ok(html.includes('id="dbgBattleDelay"'),'控制台输入框');
ok(count(html,"delay:+document.getElementById('dbgBattleDelay').value")>=2,'秘境/挑战按钮读取间隔');
ok(count(html,'opt.delay!==undefined?opt.delay:dbgBattleDelay')>=2,'两个自动答题函数使用间隔');
ok(html.includes('setBattleDelay:dbgSetBattleDelay'),'页面 API 暴露');
ok(mcp.includes("description: '每题间隔毫秒'"),'MCP 参数说明');
ok(count(mcp,'delay: a.delay || 0')>=2,'MCP 传递 delay');
ok(debug.includes('function dbgSetBattleDelay('),'调试版含间隔功能');
ok(!release.includes('dbgBattleDelay'),'正式版无间隔调试功能');

/* 双版本隔离：暂停功能在正式版保留、控制台被剔除 */
ok(release.includes('const PAUSE_NOTE='),'正式版保留暂停提示');
ok(release.includes('.op-tip{'),'正式版保留按钮气泡样式');
ok(release.includes('function showOpTip('),'正式版保留按钮气泡函数');
ok(release.includes('id="pauseQuitBtn"')&&release.includes('id="ultPauseQuitBtn"'),'正式版保留暂停退出按钮');
ok(release.includes('id="secretPauseBtn"'),'正式版保留秘境暂停按钮');
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');
ok(debug.includes('const PAUSE_NOTE=')&&debug.includes('id="dbgBattleDelay"'),'调试版保留全部功能');

console.log('\n=== v2.2.7 结果 === 通过 '+pass+' / 失败 '+fail);
if(fail) process.exitCode=1;
