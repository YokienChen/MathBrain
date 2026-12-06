/* v2.3.2 模式卡片高亮修复 + 终极挑战续玩弹窗取消键 静态验证 */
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
ok(html.includes('<!-- MathBrain v2.3.4 -->'),'HTML 顶部 v2.3.2');
ok(H.includes("const GAME_VERSION='2.3.4';"),'GAME_VERSION 2.3.4');
ok(H.includes("t('版本号 v2.3.4',GAME_VERSION==='2.3.4');"),'自检版本号');
ok(H.includes('>v2.3.4</span>'),'控制台标题版本号');
ok(/versionCode\s+55/.test(gradle),'Gradle versionCode55');
ok(/versionName\s+"2\.3\.4"/.test(gradle),'Gradle versionName2.3.4');
ok(bridge.includes('return "2.3.4";'),'Bridge version2.3.4');
ok(mcp.includes("version: '2.3.4'"),'MCP serverInfo 版本');

// ① 模式卡片高亮修复
ok(H.includes('-webkit-tap-highlight-color:transparent;   /* v2.3.2：去掉系统默认的矩形点击高亮（无视圆角、盖住二级文字） */'),'.mode-card 禁用系统矩形 tap 高亮');
ok(H.includes('.mode-card:active{transform:translateY(-4px);box-shadow:0 10px 26px rgba(0,0,0,.45);border-color:rgba(255,255,255,.5);}'),'.mode-card 圆角按压反馈');
ok(H.includes('border-radius:20px;'),'.mode-card 圆角保持不变');
// hover 反馈不受影响
ok(H.includes('.mode-card:hover{transform:translateY(-7px);box-shadow:0 16px 34px rgba(0,0,0,.5);}'),'.mode-card hover 反馈保持');

// ② 终极挑战续玩弹窗取消键
ok(H.includes("{label:'返回主页面',fn:()=>{}}   // v2.3.2：补取消键，可回主页面不消耗挑战次数"),'续玩弹窗新增返回主页面键');
ok(H.includes("{label:'继续第 '+st+' 关',primary:true,fn:()=>ultStart(true)}"),'继续按钮保留');
ok(H.includes("{label:'重新开始（覆盖旧进度）'"),'重新开始按钮保留');
ok(H.includes("{label:'取消',fn:()=>{}}"),'无存档弹窗原有取消键保留');
ok(H.includes("el.addEventListener('click',()=>{ m.style.display='none'; b.fn(); });"),'弹窗按钮点击即关闭弹窗（=回主页面）');

console.log('\n=== v2.3.2 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
