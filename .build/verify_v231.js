/* v2.3.1 上标渲染修复 + 禁0解 + 长式折行 静态验证 */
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
ok(html.includes('<!-- MathBrain v3.0.2 -->'),'HTML 顶部 v2.3.1');
ok(H.includes("const GAME_VERSION='3.0.2';"),'GAME_VERSION 2.5.0');
ok(H.includes("t('版本号 v3.0.2',GAME_VERSION==='3.0.2');"),'自检版本号');
ok(H.includes('>v3.0.2</span>'),'控制台标题版本号');
ok(/versionCode\s+64/.test(gradle),'Gradle versionCode64');
ok(/versionName\s+"3\.0\.2"/.test(gradle),'Gradle versionName3.0.2');
ok(bridge.includes('return "3.0.2";'),'Bridge version2.5.0');
ok(mcp.includes("version: '3.0.2'"),'MCP serverInfo 版本');

// ① 上标渲染修复
ok(H.includes("const EQ_SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';"),'EQ_SUP 仍是 Unicode 上标（内部表示不变）');
ok(H.includes('function eqSupHtml(s){'),'eqSupHtml 函数存在');
ok(H.includes("replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g"),'eqSupHtml 覆盖全部上标字符');
ok((H.match(/eqSupHtml\(currentProblem\)/g)||[]).length===2,'解方程题面两处渲染均走 eqSupHtml');
ok(H.includes("problemText.innerHTML=eqSupHtml(currentProblem);   // v2.3.1 同上，防止覆盖回纯文本"),'第二渲染分支不会被 textContent 覆盖');

// ② 禁 0 解
ok(H.includes("leadMax:6,  leadPosP:1,  other:50,  root:20, zeroOk:false}"),'71-80 禁 0');
ok(H.includes("leadMax:10, leadPosP:1,  other:100, root:30, zeroOk:false}"),'81-90 禁 0');
ok(H.includes("leadMax:25, leadPosP:.8, other:200, root:40, zeroOk:false}"),'91-100 禁 0');
ok(H.includes("other:8*Math.pow(3,n-1),  zeroOk:false}"),'第3区（zone2）禁 0');
ok(H.includes("other:10*Math.pow(4,n-1), zeroOk:false}"),'第4区（zone3）禁 0');
ok(H.includes("other:15*Math.pow(4,n-1), zeroOk:false}"),'第5区（zone4）禁 0');
ok(H.includes("{zone:0, k:n,   leadMin:1,   leadMax:1,   root:5,  small:0,  other:0,                  zeroOk:true }"),'第1区仍允许 0');
ok(H.includes("{zone:1, k:n-1, leadMin:1,   leadMax:1,   root:10, small:0,  other:0,                  zeroOk:true }"),'第2区仍允许 0');
ok((H.match(/eqGenRoots\(one\?1:2,cfg\.root,0,cfg\.zeroOk!==false\)/g)||[]).length===1,'二次有解分支尊重 zeroOk');
ok((H.match(/eqGenRoots\(one\?1:2,Math\.min\(cfg\.root,5\),0,cfg\.zeroOk!==false\)/g)||[]).length===1,'二次兜底分支尊重 zeroOk');

// ③ 长式折行
ok(H.includes('function fitProblemLine(el,minPx,allowWrap)'),'fitProblemLine 增加 allowWrap 参数');
ok(H.includes("el.style.whiteSpace='normal';"),"放不下时改为折行");
ok(H.includes("el.style.wordBreak='keep-all';"),'折行时 keep-all 不拆项');
ok(H.includes('fitProblemLine(problemText,12,currentMode===\'eq\');   // v2.3.1：解方程长式最小字号放不下时折行'),'出题入口按模式启用折行');
ok(H.includes('fitProblemLine(problemText,12,currentMode===\'eq\');'),'resize 重建时同样按模式启用折行');
ok(H.includes('if(!allowWrap||scaled>=(minPx||10)){'),'未到最小字号仍优先单行缩放');

// 原有单行逻辑不受影响（心算/比大小仍 nowrap 强制单行）
ok(H.includes('white-space:nowrap;overflow:hidden;'),'.problem 默认仍单行');

console.log('\n=== v2.3.1 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
