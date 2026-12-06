/* v2.3.0 解方程模式 静态验证 */
const fs=require('fs');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/';
const html=fs.readFileSync(root+'数学_升级版.html','utf8').replace(/\r/g,'');
const gradle=fs.readFileSync(root+'.build/app/app/build.gradle','utf8');
const java=fs.readFileSync(root+'.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'.build/mcp/server.js','utf8');
const release=fs.readFileSync(root+'.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'.build/app/app/src/debug/assets/index.html','utf8');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;}else{fail++;console.log('FAIL:',m);} }
function count(s,sub){ let n=0,i=0; while((i=s.indexOf(sub,i))>=0){n++;i+=sub.length;} return n; }

/* 版本号 */
ok(html.includes('<!-- MathBrain v2.5.3 -->'),'HTML顶部v2.5.0');
ok(html.includes("const GAME_VERSION='2.5.3'"),'GAME_VERSION 2.5.0');
ok(html.includes("t('版本号 v2.5.3',GAME_VERSION==='2.5.3')"),'自检版本号');
ok(html.includes('>v2.5.3</span>'),'控制台标题版本号');
ok(/versionCode\s+61/.test(gradle),'Gradle versionCode61');
ok(/versionName\s+"2\.5\.3"/.test(gradle),'Gradle versionName2.5.3');
ok(java.includes('return "2.5.3";'),'Bridge version2.5.0');
ok(mcp.includes("version: '2.5.3'"),'MCP serverInfo 版本');

/* 模式入口 */
ok(html.includes('id="modeEq"'),'模式卡片#modeEq');
ok(html.includes('解方程模式'),'模式卡片标题');
ok(html.includes("mode==='eq'?'解方程':mode==='sys'?'方程组':'比大小'"),'难度弹窗标题四分支（v2.4.0 方程组）');
ok(html.includes("if(modeEq) modeEq.addEventListener('click',()=>diffSelectOpen('eq'));"),'卡片点击进入难度选择');
ok(html.includes('id="eqBoxes"'),'答题框容器#eqBoxes');
ok(html.includes('.eq-box{'),'答题框样式');
ok(html.includes('.eq-box.sel{'),'选中态样式');
ok(html.includes('.keyboard-eq{'),'解方程键盘布局');
ok(html.includes('.key-neg{'),'负号键样式');
ok(html.includes('.key-na{'),'N/A键样式');

/* 出题引擎：关卡表 */
ok(html.includes('function eqDegree(s){ return Math.floor((s-1)/50)+1; }'),'次数映射（每50关+1）');
ok(html.includes("{kind:'axb', root:10, coeff:25}"),'1-10 关 ax=b（a,b 非负≤25）');
ok(html.includes("{kind:'lin', root:10, coeff:25}"),'11-20 关（解0-10/系数±25）');
ok(html.includes("{kind:'lin', root:20, coeff:80}"),'21-35 关（解±20/系数±80）');
ok(html.includes("return {kind:'lin', root:40, coeff:200};"),'36-50 关（解±40/系数±200）');
ok(html.includes('{n:n, p2:1,   p1:0,   p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:10,  root:5}'),'51-60 必有2解');
ok(html.includes('{n:n, p2:.92, p1:.08, p0:0,    leadMin:1,   leadMax:1,  leadPosP:1,  other:30,  root:10}'),'61-70 92%/8%');
ok(html.includes('{n:n, p2:.83, p1:.07, p0:.10,  leadMin:1,   leadMax:6,  leadPosP:1,  other:50,  root:20, zeroOk:false}'),'71-80 83%/7%/10%');
ok(html.includes('{n:n, p2:.83, p1:.07, p0:.10,  leadMin:1,   leadMax:10, leadPosP:1,  other:100, root:30, zeroOk:false}'),'81-90');
ok(html.includes('{n:n, p2:.83, p1:.07, p0:.10,  leadMin:-25, leadMax:25, leadPosP:.8, other:200, root:40, zeroOk:false}'),'91-100 ±25 正80%');
ok(html.includes('{zone:0, k:n,   leadMin:1,   leadMax:1,   root:5,  small:0,  other:0,                  zeroOk:true }'),'第1区 必有n解/首一/±5');
ok(html.includes('{zone:1, k:n-1, leadMin:1,   leadMax:1,   root:10, small:0,  other:0,                  zeroOk:true }'),'第2区 至少n-1解/±10');
ok(html.includes("other:8*Math.pow(3,n-1)"),'第3区 系数≤8·3^(n-1)');
ok(html.includes('{zone:2, k:n-2, leadMin:1,   leadMax:5,   root:20, small:5,  other:8*Math.pow(3,n-1),  zeroOk:false}'),'第3区 首一1-5/±20/一半±5');
ok(html.includes('{zone:3, k:n-2, leadMin:-8,  leadMax:8,   root:30, small:10, other:10*Math.pow(4,n-1), zeroOk:false}'),'第4区 ±8/±30/一半±10');
ok(html.includes('{zone:4, k:n-2, leadMin:-10, leadMax:10,  root:40, small:12, other:15*Math.pow(4,n-1), zeroOk:false}'),'第5区 ±10/±40/一半±12/禁0');
ok(html.includes("needSmall=small>0?Math.min(Math.ceil(k/2),avail(small)):0"),'至少一半解属 small 范围');
ok(html.includes('function eqPolyFrom(multiset,lead){'), 'BigInt 多项式构造');
ok(html.includes('function eqHasIntRoot2(A,b,c){'),'无整数解判定');
ok(html.includes('function eqPickLead(cfg){'),'首项系数抽样（正80%）');
ok(html.includes('function eqFormat(coeffs){'),'方程显示格式（系数1省略/上标/−）');
ok(html.includes("const EQ_SUP='⁰¹²³⁴⁵⁶⁷⁸⁹'"),'上标字符');

/* 出题/渲染接入 */
ok(html.includes("else if(currentMode==='eq'){\n    // v2.3.0 解方程：内容关直接决定最高次与区间（不启用缓冲带）"),'generateProblem 解方程分支');
ok(html.includes('generateEquationProblem(dStage);'),'调用出题');
ok(html.includes("if(currentMode==='eq'){\n    // v2.3.1：上标用 <sup> 渲染，避免 WebView 字体缺 ⁴ 字形"),'渲染分支（显示答题框）');
ok(html.includes('eqInputs=new Array(boxCount).fill(\'\')'),'每题重置答题框（v2.5.0 支持缓冲题双框）');

/* 键盘与输入 */
ok(html.includes("{text:'−',cls:'key-neg'}"),'负号键');
ok(html.includes("{text:'N/A',cls:'key-na'}"),'N/A键');
ok(html.includes('function handleEqKey(key){'),'handleEqKey');
ok(html.includes("if(eqInputs[i]!=='') return;                 // 仅空框可输入 N/A"),'N/A 仅空框可输入');
ok(html.includes("eqInputs[i]= eqInputs[i].charAt(0)==='-' ? eqInputs[i].slice(1) : '-'+eqInputs[i];"),'负号切换');
ok(html.includes("eqInputs[i]= eqInputs[i]==='N/A' ? '' : eqInputs[i].slice(0,-1);"),'删除：N/A 一键清空');
ok(html.includes('function eqNextEmpty(i){'),'N/A 填后自动跳下一空框');
ok(html.includes("d.addEventListener('click',()=>{ if(!gameActive||answerLocked) return; eqSel=i; eqRenderBoxes(); });"),'点框选位');
ok(html.includes("else if(k==='-') handleEqKey('−');"),'物理键负号');
ok(html.includes("else if(k==='n'||k==='N') handleEqKey('N/A');"),'物理键 N/A');

/* 判题 */
ok(html.includes("if(currentMode!=='eq' && currentMode!=='sys' && currentInput===\"\") return;"),'空输入拦截放行解方程/方程组');
ok(html.includes("if(eqInputs.some(v=>v==='')) return;"),'有空框不判题');
ok(html.includes('if(!eqRootMult[v] || cnt[v]>eqRootMult[v]) bad=true;'),'v2.3.3 重数判题');
ok(html.includes('correct=!bad;'),'重根多重集判题（顺序无关）');
ok(html.includes("// v2.3.0 解方程：答错血量同心算，框全清空但不进下一题"),'答错清框不进题');
ok(html.includes("eqInputs=eqInputs.map(()=>'' );\n        eqSel=0;\n        eqRenderBoxes();"),'清空实现');

/* 结算与调试台 */
ok(html.includes("const isHard=currentDifficulty==='hard' && currentMode!=='eq' && currentMode!=='sys';"),'解方程/方程组不显示超过百分比');
ok(html.includes('<option value="eq">解方程</option>'),'调试台模式选项');
ok(html.includes('// v2.3.0 解方程：正确=按解填框（重根补 N/A）；错误=篡改第一个数字框'),'调试台自动答题支持');

/* 双版本资源 */
for(const [name,src] of [['正式版',release],['调试版',debug]]){
  ok(src.includes('function generateEquationProblem(s){'),name+'含出题引擎');
  ok(src.includes('function handleEqKey(key){'),name+'含键盘输入');
  ok(src.includes('id="eqBoxes"'),name+'含答题框容器');
  ok(src.includes('id="modeEq"'),name+'含模式卡片');
}
ok(!/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release),'正式版无控制台标记');
ok(debug.includes('<option value="eq">解方程</option>'),'调试版控制台含解方程选项');

console.log('\n=== v2.3.0 结果 === 通过 '+pass+' / 失败 '+fail);
if(fail) process.exitCode=1;
