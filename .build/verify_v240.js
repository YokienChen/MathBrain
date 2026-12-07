/* v2.4.0 方程组模式 静态验证 */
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

/* 模式入口与 UI */
ok(H.includes('class="mode-card sys" id="modeSys"'),'模式卡片#modeSys');
ok(H.includes('<div class="mode-title">方程组模式</div>'),'模式卡片标题');
ok(H.includes("if(modeSys) modeSys.addEventListener('click',()=>diffSelectOpen('sys'));"),'卡片点击进入难度选择');
ok(H.includes("mode==='sys'?'方程组'"),'难度弹窗标题含方程组');
ok(H.includes('id="sysBoxes"'),'答题框容器#sysBoxes');
ok(H.includes('.sys-boxes{'),'答题框容器样式');
ok(H.includes('.sys-box.sel{'),'选中态样式');
ok(H.includes('.sys-label{font-size:1.4rem;line-height:1.4;color:#ffe082;'),'变量名标签样式（v2.4.1 同高对齐）');
ok(H.includes("lab.textContent=sysVars[i]+' = ';"),'框前“未知数 = ”标签');
ok(H.includes('.keyboard-sys{grid-template-columns:repeat(4,1fr);'),'方程组键盘布局');
ok(H.includes("keyboard.className='keyboard keyboard-sys';"),'键盘切换到方程组布局');
ok(H.includes("{text:'−',cls:'key-neg'}"),'负号键');
ok(!/\{text:'N\/A'/.test(H.slice(H.indexOf("currentMode==='sys'"),H.indexOf("function handleCalcKey"))),'方程组键盘无 N/A 键');

/* 关卡 / 分区配置 */
ok(H.includes("const n=Math.min(26,Math.max(1,Math.floor((s-1)/50)+1));"),'每50关+1未知数，最多26元');
ok(H.includes("const zone=Math.min(4,Math.max(0,Math.floor(((s-1)%50)/10)));"),'每50关分5区各10关');
ok(H.includes("return {n:n,zone:zone,max:[8,12,20,30,40][zone],small:[0,0,15,20,25][zone]};"),'五区答案范围表');
ok(H.includes('const SYS_VARS=[\'x\',\'y\',\'z\',\'w\']'),'变量从 x,y,z,w 开始');
ok(H.includes(".filter(c=>c!=='x'&&c!=='y'&&c!=='z'&&c!=='w'));"),'其后 a..z 共26个');
ok(H.includes('sysVars=SYS_VARS.slice(0,sysN);'),'按未知数个数取名');
ok(H.includes('sysRhs=sysMat.map(row=>row.reduce((sum,c,i)=>sum+c*sysSol[i],0));'),'由解反推常数项（保证有解）');
ok(H.includes('currentAnswer=sysSol.join(\',\');'),'判题走解向量');

/* 答案范围：一半落小范围 */
ok(H.includes('const need=Math.ceil(cfg.n/2);'),'一半答案取小范围');
ok(H.includes('for(let i=0;i<cfg.n;i++) if(Math.abs(a[i])>cfg.small) idx.push(i);'),'定位超出小范围的答案');
ok(H.includes('while(k<idx.length && smallCnt()<need)'),'补足一半小范围答案');
ok(H.includes(':getRandomInt(-3,3);'),'系数为小整数');
ok(H.includes('while(nz<2 && zeros.length){'),'每条算式至少两个未知数');

/* 首未知数不可由少算式得出 + 唯一解 */
ok(H.includes('const SYS_P=1000003;'),'模素数判非零');
ok(H.includes('function sysInvRowNonzero(M){'),'A⁻¹ 第一行非零检查');
ok(H.includes('for(let i=0;i<n;i++) if(a[i][n]===0) return false;'),'任一项为零则拒绝');
ok(H.includes('if(sysInvRowNonzero(M)) return M;'),'拒绝过于简单的方程组');
ok(H.includes('// 兜底：首行全 1、其余行仅对角 −1 ⇒ A⁻¹ 第一行为全 1'),'兜底矩阵也满足约束');
ok(H.includes('row.fill(1);'),'兜底矩阵首行全 1');
ok(H.includes('else row[i]=-1;'),'兜底矩阵对角 −1');

/* 题面格式与多行渲染 */
ok(H.includes('function sysFormatEq(a,b){'),'算式格式化');
ok(H.includes("return parts.join('')+' = '+(b<0?'−'+Math.abs(b):String(b));"),'常数项负数用 −');
ok(H.includes("currentProblem=sysLines.join('\\n');"),'每行一个算式');
ok(H.includes("function sysProblemHtml(){ return sysLines.map(l=>'<span class=\"sys-line\">'+l+'</span>').join(''); }"),'多行题面渲染');
ok(H.includes('.problem.sys-problem{white-space:normal;overflow:visible;line-height:1.22;font-family:\'Courier New\',monospace;}'),'方程组题面允许折行且等宽字体');
ok(H.includes('function sysFitProblem(){'),'题面自适应字号');
ok(H.includes('Math.floor(200/sysN)'),'按未知数个数限制字号');

/* 出题接入 / 判题 / 答错 */
ok(H.includes('generateSystemProblem(dStage);'),'generateProblem 方程组分支');
ok(H.includes('problemText.innerHTML=sysProblemHtml();'),'题面渲染接入');
ok(H.includes('sysRenderBoxes();'),'答题框渲染接入');
ok(H.includes("if(sysInputs.some(v=>!/^-?\\d+$/.test(v))) return;"),'空框/非法输入不判');
ok(H.includes('correct=sysInputs.every((v,i)=>parseInt(v,10)===sysSol[i]);'),'逐框一一对应判题');
ok(H.includes('// v2.4.0 方程组：答错同心算扣血，框全清空但不进下一题'),'答错行为');
ok(H.includes("sysInputs=sysInputs.map(()=>'' );\n        sysSel=0;\n        sysRenderBoxes();"),'答错清框实现');
ok(H.includes("else if(k==='-'||k==='−') handleSysKey('−');"),'物理键盘负号');
ok(H.includes("else if(k==='Enter') handleSysKey('提交');"),'物理键盘提交');

/* 结算 / 调试台 */
ok(!H.includes('id="percentileRow"')&&H.includes('MODE_LABEL[currentMode]'),'v3.1.4 方程组结算不再显示超过百分比');
ok(H.includes('<option value="sys">方程组</option>'),'调试台模式选项');
ok(H.includes('// v2.4.0 方程组：正确=逐框填解；错误=篡改第一个未知数'),'调试台自动答题支持');

/* 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('function generateSystemProblem(s){'),name+'含出题引擎');
  ok(src.includes('function handleSysKey(key){'),name+'含键盘输入');
  ok(src.includes('id="sysBoxes"'),name+'含答题框容器');
  ok(src.includes('id="modeSys"'),name+'含模式卡片');
  ok(src.includes('MathBrain v3.1.4'),name+'版本号');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');
ok(debug.includes('<option value="sys">方程组</option>'),'调试版控制台含方程组选项');

console.log('\n=== v2.4.0 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
