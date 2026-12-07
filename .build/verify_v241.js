/* v2.4.1 方程组体验优化 静态验证 */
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

/* 版本同步 */
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML顶部v2.5.0');
ok(H.includes("const GAME_VERSION='3.1.4';"),'GAME_VERSION 2.5.0');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"),'自检版本号');
ok(H.includes('>v3.1.4</span>'),'控制台标题版本号');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName3.1.4');
ok(bridge.includes('return "3.1.4";'),'Bridge version2.5.0');
ok(mcp.includes("version: '3.1.4'"),'MCP serverInfo 版本');

/* 1. 题干字体与答题框对齐 */
ok(H.includes(".problem.sys-problem{white-space:normal;overflow:visible;line-height:1.22;font-family:'Courier New',monospace;}"),'方程组题面显式等宽字体');
ok(H.includes("/* v2.4.1：全局 * 选择器会直接覆盖 span 的继承字体，必须显式声明等宽字体 */"),'星号选择器覆盖说明');
ok(H.includes('.sys-line{display:block;white-space:nowrap;word-break:keep-all;font-family:\'Courier New\',monospace;}'),'每行算式显式等宽字体');
ok(H.includes('/* v2.4.1：标签与输入值同字号同行高，保证 x = 与数字在同一水平线 */'),'对齐修复注释');
ok(H.includes('.sys-label{font-size:1.4rem;line-height:1.4;color:#ffe082;'),'标签字号 1.4rem');
ok(H.includes('.sys-val{display:inline-block;min-width:48px;line-height:1.4;text-align:center;color:#bb86fc;font-family:\'Courier New\',monospace;font-size:1.4rem;font-weight:bold;}'),'输入值同字号同行高');
ok(/\.sys-label\{font-size:([0-9.]+)rem;line-height:([0-9.]+);[\s\S]*?\.sys-val\{[\s\S]*?font-size:\1rem;font-weight:bold;\}/.test(H),'标签与输入值字号一致');

/* 2. 分区系数约束 */
ok(H.includes("if(n===1 && zone===4) return {n:2,zone:zone,max:10,small:0,special:true};"),'一元第5区转二元过渡题');
ok(H.includes("if(n===2 && zone<=1) return {n:n,zone:zone,max:[4,8][zone],small:0};"),'二元前两区答案范围 ±4/±8');
ok(H.includes("if(n===3 && zone<=1) return {n:n,zone:zone,max:[5,10][zone],small:0};"),'三元前两区答案范围 ±5/±10');
ok(H.includes('const v=(j===0&&zone<=2)?getRandomInt(1,3):getRandomInt(-3,3);'),'前三区 x 系数为正');
ok(H.includes('if(zone===0){\n      const j=getRandomInt(0,n-1);\n      for(let i=0;i<n;i++) M[i][j]=1;'),'第1区存在一列系数全为1');
ok(H.includes('if(zone<=1){ const i=getRandomInt(0,n-1); M[i][0]=1; }'),'第1、2区至少一项 x 系数为1');
ok(H.includes('if(zone<=2){\n    const M=[];\n    for(let i=0;i<n;i++){\n      const row=new Array(n).fill(0);\n      row[0]=1;'),'前三区兜底矩阵 x 列全1');
ok(H.includes('sysMat=sysGenMatrix(sysN,cfg);'),'出题引擎传入分区配置');

/* 3. 一元第5区过渡题 */
ok(H.includes('if(cfg&&cfg.special){'),'过渡题专用分支');
ok(H.includes('const k=getRandomInt(1,3);'),'kx 的 k 为 1~3');
ok(H.includes('const a=getRandomInt(1,3)*(Math.random()<0.5?-1:1);'),'ax 的 a 为非零小整数');
ok(H.includes('const b=getRandomInt(1,3)*(Math.random()<0.5?-1:1);'),'by 的 b 为非零小整数');
ok(H.includes('if(k!==0 && b!==0) return [[k,0],[a,b]];'),'首式只含 x、次式含两项且唯一解');
ok(H.includes('// v2.4.1 一元第 5 区过渡题：kx=m + ax+by=c；首式直接给 x，跳过“不可少算式”约束'),'过渡题跳过少算式约束');
ok(H.includes('return [[1,0],[1,1]];'),'过渡题兜底矩阵');
ok(H.includes('max:10,small:0,special:true'),'过渡题两解均在 ±10');

/* 保留 v2.4.0 既有行为 */
ok(H.includes('function generateSystemProblem(s){'),'方程组出题引擎仍在');
ok(H.includes('function handleSysKey(key){'),'键盘输入仍在');
ok(H.includes('id="sysBoxes"'),'答题框容器仍在');
ok(H.includes('correct=sysInputs.every((v,i)=>parseInt(v,10)===sysSol[i]);'),'逐框判题仍在');
ok(!H.includes('id="percentileRow"')&&H.includes('MODE_LABEL[currentMode]'),'v3.1.4 方程组结算仍不显示超过百分比');
ok(H.includes('<option value="sys">方程组</option>'),'调试台仍支持方程组');
ok(H.includes('if(sysInvRowNonzero(M)) return M;'),'其它分区仍拒绝过于简单方程组');
ok(H.includes('while(nz<2 && zeros.length){'),'其它分区每条算式仍至少两个未知数');

/* 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('MathBrain v3.1.4'),name+'版本号');
  ok(src.includes('if(n===1 && zone===4) return {n:2,zone:zone,max:10,small:0,special:true};'),name+'含过渡题规则');
  ok(src.includes(".sys-line{display:block;white-space:nowrap;word-break:keep-all;font-family:'Courier New',monospace;}"),name+'含题干字体修复');
  ok(src.includes('.sys-label{font-size:1.4rem;line-height:1.4;'),name+'含答题框对齐修复');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');
ok(debug.includes('<option value="sys">方程组</option>'),'调试版控制台含方程组选项');

console.log('\n=== v2.4.1 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
