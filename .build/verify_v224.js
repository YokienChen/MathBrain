/* v2.2.7 调试控制台 + MCP 接口 静态验证 */
const fs=require('fs'),path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'.build/mcp/server.js','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }

/* 版本 */
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML顶部v2.5.0');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName3.1.4');
ok(java.includes('return "3.1.4";'),'Bridge version2.5.0');
ok(html.includes("const GAME_VERSION='3.1.4'"),'GAME_VERSION 常量');

/* 控制台 DOM */
['dbgModal','dbgStatus','dbgLog','dbgMode','dbgDiff','dbgStage','dbgFromStart','dbgJump','dbgSetStage',
 'dbgForceKind','dbgForceSide','dbgForceSpecial','dbgForceDouble','dbgForceApply','dbgForceClear',
 'dbgAutoN','dbgAutoMode','dbgAutoDelay','dbgAutoStart','dbgAutoStop','dbgLifePct','dbgLife',
 'dbgCurType','dbgCurN','dbgCurAdd','dbgCurSet','dbgCurZero','dbgCurNow',
 'dbgPetLv','dbgSkillLv','dbgSkillAll','dbgSkillUnlockAll','dbgSkillCards','dbgGiftFill','dbgGiftClear',
 'dbgSecretStage','dbgBattleAutoN','dbgBattleDelay','dbgBattleAutoMode','dbgUltFresh','dbgSecretStart',
 'dbgSecretAuto','dbgUltStart','dbgUltAuto','dbgBattleStop','dbgUltUnlimited',
 'dbgExport','dbgImportText','dbgImport','dbgClear','dbgSelfTest','dbgClose'
].forEach(id=>ok(html.includes('id="'+id+'"'),'控制台DOM#'+id));

/* 控制台 API 与钩子 */
['open:dbgOpen','close:dbgClose','status:dbgStatus','jump:dbgJump','setStage:dbgSetStage',
 'step:dbgStepAnswer','auto:dbgAutoPlay','stop:dbgStopAuto','force:dbgSetForce','setLife:dbgSetLife',
 'addCoins:dbgAddCoins','currency:dbgCurrency','setSkills:dbgSetSkills','unlockAllSkills:dbgUnlockAllSkills',
 'addSkillCards:dbgAddSkillCards','giftFill:dbgGiftFill','giftClear:dbgGiftClear',
 'ultUnlimited:dbgSetUltUnlimited','ultStart:dbgUltStart','secretStart:dbgSecretStart',
 'secretAuto:dbgSecretAuto','ultAuto:dbgUltAuto','stopBattles:dbgStopBattles','setBattleDelay:dbgSetBattleDelay',
 'exportSaves:dbgExportSaves','importSaves:dbgImportSaves',
 'clearSaves:dbgClearSaves','selfTest:dbgSelfTest','forceFast:'
].forEach(s=>ok(html.includes(s),'API:'+s));
ok(html.includes('window.addEventListener(\'DOMContentLoaded\',dbgInit)'),'控制台初始化绑定DOMContentLoaded');
ok(html.includes("e.ctrlKey && e.shiftKey && (e.key==='D'||e.key==='d')"),'Ctrl+Shift+D 打开控制台');
ok(html.includes('if(clicks>=5){ clicks=0; first=0; dbgOpen(); }'),'连点标题 5 下打开控制台');
ok(html.includes('now-first>2000'),'连点窗口 2 秒');
ok(html.includes("data-cur-quick=\"100000000\""),'快捷加 1 亿按钮');
ok(html.includes("dbgCurrency(curType(),curN(),'set')"),'货币设为任意值');
ok(html.includes("dbgCurrency(curType(),0,'zero')"),'货币清零');
ok(html.includes('debugFastMode'),'自动答题快进钩子');
ok(html.includes('dbgForce.side===\'A\''),'缓冲带强制A区钩子');
ok(html.includes('dbgForce.side===\'B\''),'缓冲带强制B区钩子');
ok(html.includes('forceDoubleDebug'),'强制双指数钩子');
ok(html.includes('dbgForce.special'),'强制 π/e 钩子');
ok(!html.includes("window.confirm('确定清除所有本地存档？')"),'清存档不用 WebView 不支持的 confirm');

/* MCP server */
['game_status','game_problem','game_jump','game_set_stage','game_answer','game_auto','game_stop',
 'game_force','game_set_life','game_add_coins','game_currency','game_set_skills','game_unlock_skills','game_add_skill_cards','game_gift_fill','game_gift_clear',
 'game_ult_unlimited','game_secret_auto','game_ult_auto','game_battle_stop','game_selftest','game_screenshot',
 'game_export_saves','game_import_saves','game_clear_saves','game_eval'
].forEach(n=>ok(mcp.includes("name: '"+n+"'"),'MCP工具:'+n));
ok(mcp.includes('protocolVersion: \'2024-11-05\''),'MCP 协议版本');
ok(mcp.includes('tools/list'),'MCP tools/list');
ok(mcp.includes('tools/call'),'MCP tools/call');
ok(mcp.includes('remote-debugging-port'),'CDP 端口驱动');
ok(mcp.includes('window.MathBrainDebug'),'MCP 调用游戏调试 API');
ok(mcp.includes('Page.captureScreenshot'),'MCP 截图能力');
const cfg=path.join(process.env.USERPROFILE||'', '.workbuddy','mcp.json');
ok(fs.existsSync(cfg),'MCP 配置文件已写入用户目录');
if(fs.existsSync(cfg)) ok(fs.readFileSync(cfg,'utf8').includes('mathbrain-game'),'MCP 配置含 mathbrain-game');

/* 正式版 / 调试版拆分 */
const buildScript=fs.readFileSync(root+'.build/make_release_html.js','utf8');
const manifest=fs.readFileSync(root+'.build/app/app/src/main/AndroidManifest.xml','utf8');
ok(html.includes('/* DBG_CONSOLE_CSS_START */')&&html.includes('/* DBG_CONSOLE_CSS_END */'),'CSS 控制台标记');
ok(html.includes('/* DBG_CONSOLE_JS_START */')&&html.includes('/* DBG_CONSOLE_JS_END */'),'JS 控制台标记');
ok(html.includes('<!-- DBG_CONSOLE_HTML_START -->')&&html.includes('<!-- DBG_CONSOLE_HTML_END -->'),'HTML 控制台标记');
ok(buildScript.includes("'/* DBG_CONSOLE_CSS_START */'"),'构建脚本识别 CSS 标记');
ok(buildScript.includes('main/assets/index.html')&&buildScript.includes('debug/assets/index.html'),'构建脚本输出两份 HTML');
ok(/applicationIdSuffix\s+'\.debug'/.test(gradle),'调试版独立包名后缀');
ok(gradle.includes('manifestPlaceholders = [appLabel: "最强大脑·调试"]'),'调试版应用名区分');
ok(manifest.includes('android:label="${appLabel}"'),'Manifest 使用可替换应用名');
const releaseHtml=fs.readFileSync(root+'.build/app/app/src/main/assets/index.html','utf8');
const debugHtml=fs.readFileSync(root+'.build/app/app/src/debug/assets/index.html','utf8');
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(releaseHtml),'正式版资源已剔除控制台');
ok(debugHtml.includes('id="dbgModal"')&&debugHtml.includes('window.MathBrainDebug'),'调试版资源保留控制台');

console.log('\n=== v2.2.7 结果 === 通过 '+pass+' / 失败 '+fail);
