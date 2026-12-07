/* v2.3.4 秘境/终极题面与输入、解方程上标统一字体 静态验证 */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
let pass=0,fail=0;
function ok(c,msg){ if(c){pass++;} else {fail++;console.log('FAIL:',msg);} }

const html=fs.readFileSync(root+'/数学_升级版.html','utf8');
const gradle=fs.readFileSync(root+'/.build/app/app/build.gradle','utf8');
const bridge=fs.readFileSync(root+'/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'/.build/mcp/server.js','utf8');
const H=html.replace(/\r/g,'');

// 版本同步
ok(html.includes('<!-- MathBrain v3.1.5 -->'),'HTML 顶部 v2.5.0');
ok(H.includes("const GAME_VERSION='3.1.5';"),'GAME_VERSION 2.5.0');
ok(H.includes("t('版本号 v3.1.5',GAME_VERSION==='3.1.5');"),'自检版本号');
ok(H.includes('>v3.1.5</span>'),'控制台标题版本号');
ok(/versionCode\s+70/.test(gradle),'Gradle versionCode69');
ok(/versionName\s+"3\.1\.5"/.test(gradle),'Gradle versionName3.1.4');
ok(bridge.includes('return "3.1.5";'),'Bridge version2.5.0');
ok(mcp.includes("version: '3.1.5'"),'MCP serverInfo 版本');

// 参照字体（其它模式）
ok(H.includes(".problem{\n  font-size:3.4rem;font-weight:bold;color:#ffeb3b;margin-bottom:8px;\n  font-family:'Courier New',monospace;"),'.problem 参照字体 Courier New');
ok(H.includes("color:#bb86fc;font-family:'Courier New',monospace;\n  white-space:nowrap"),'.input-display 参照字体 Courier New');

// 秘境
ok(H.includes("display:inline-block;max-width:100%;font-family:'Courier New',monospace;}   /* v2.3.4：与其它模式题干同字体 */"),'.secret-q 已改 Courier New');
ok(H.includes(".secret-input{min-height:28px;font-size:1.5rem;color:#fff;letter-spacing:3px;font-family:'Courier New',monospace;}"),'.secret-input 已改 Courier New');

// 终极挑战
ok(H.includes(".ult-q{font-size:clamp(.9rem,3.2vw,1.6rem);font-weight:bold;color:#ffeb3b;text-shadow:0 0 14px rgba(255,220,60,.45);text-align:center;line-height:1.35;white-space:nowrap;overflow-wrap:normal;display:inline-block;max-width:100%;font-family:'Courier New',monospace;}"),'.ult-q 已改 Courier New');
ok(/\.ult-input\{[^}]*font-family:'Courier New',monospace;/.test(H),'.ult-input 已改 Courier New');
ok((()=>{const d=(/\.ult-input\.hint\{([^}]*)\}/.exec(H)||[])[1]||'';return d.length>0&&!/font-family/.test(d);})(),'.ult-input.hint 仍保留（继承字体）');

// 解方程次数（上标）
ok(H.includes(".problem sup{font-family:'Courier New',monospace;}"),'.problem sup 上标显式 Courier New');
ok(H.includes("problemText.innerHTML=eqSupHtml(currentProblem);"),'解方程上标仍走 <sup> 渲染');

// 秘境/终极其它样式未被破坏
ok(H.includes('.secret-q .fire{color:#ff7043;'),'秘境 🔥 span 保留');
ok(H.includes('.ult-q .fire{color:#ff7043;'),'终极 🔥 span 保留');

console.log('\n=== v2.3.4 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
