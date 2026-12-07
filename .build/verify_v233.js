/* v2.3.3 无解语义修复 + 重根重复填法 静态验证 */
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
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML 顶部 v2.3.3');
ok(H.includes("const GAME_VERSION='3.1.4';"),'GAME_VERSION 2.5.0');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"),'自检版本号');
ok(H.includes('>v3.1.4</span>'),'控制台标题版本号');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName3.1.4');
ok(bridge.includes('return "3.1.4";'),'Bridge version2.5.0');
ok(mcp.includes("version: '3.1.4'"),'MCP serverInfo 版本');

// ① 无解 = 判别式<0
ok(H.includes('// v2.3.3：无解必须是判别式 < 0（无实数解），不能把"有实数解但非整数"混进来'),'无解语义注释');
ok(H.includes('if(BigInt(b)*BigInt(b)-4n*A*c<0n){ coeffs=[c,BigInt(b),A]; roots=[]; break; }'),'判别式<0 才接受无解');
ok(H.includes('const c=(A>0n)?BigInt(cMag):-BigInt(cMag);'),'c 与 A 同号保证 4Ac>0');
ok(H.includes('兜底 x²+1=0（D=-4）'),'无解兜底仍是 D<0');
// 高次方程无"无解"分支：所有区 k>=1 且 eqGenRoots 保底
ok(H.includes('{zone:0, k:n,   leadMin:1,   leadMax:1,   root:5,  small:0,  other:0,'),'高次第1区 k=n≥1');
ok(H.includes('{zone:1, k:n-1, leadMin:1,   leadMax:1,   root:10, small:0,  other:0,'),'高次第2区 k=n-1≥1');
ok(H.includes('else k=getRandomInt(Math.max(1,n-2),n);'),'高次第3-5区 k≥1');
ok(H.includes('k=Math.max(1,Math.min(k,avail(range)));'),'eqGenRoots 至少产 1 根');

// ② 重数表 + 判题放宽
ok(H.includes('function eqRootMultiplicity(coeffs,r){'),'综合除法重数函数');
ok(H.includes('q[d-1]=c[d];\n    for(let i=d-2;i>=0;i--) q[i]=c[i+1]+rb*q[i+1];'),'综合除法下标正确（商不越界）');
ok(H.includes('let eqRootMult={};'),'重数表状态');
ok(H.includes('roots.forEach(r=>{ eqRootMult[r]=eqRootMultiplicity(coeffs,r); });'),'出题时同步重数表');
ok(H.includes('if(!eqRootMult[v] || cnt[v]>eqRootMult[v]) bad=true;'),'数字出现次数上限=重数');
ok(H.includes('for(const r of eqRoots) if(!cnt[r]) bad=true;'),'每个不同解至少填一次');
ok(H.includes('correct=!bad;'),'最终判定');

console.log('\n=== v2.3.3 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
