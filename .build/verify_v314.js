/* v3.1.4 专项验证：结算模式名 / 移除百分比 / 个人最高分与彩色星光 /
   秘境关卡号 / 宠物不可点 / BGM 生命周期 / 克隆体渐变 id 去重（盾牌颜色） */
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
let pass=0,fail=0;
function ok(c,m){ if(c) pass++; else { fail++; console.log('FAIL:',m); } }
const html=fs.readFileSync(root+'/数学_升级版.html','utf8');
const H=html.replace(/\r/g,'');
const js=H.match(/<script>([\s\S]*?)<\/script>/)[1];
const gradle=fs.readFileSync(root+'/.build/app/app/build.gradle','utf8');
const bridge=fs.readFileSync(root+'/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'/.build/mcp/server.js','utf8');

function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{')depth++; else if(src[i]==='}'){depth--;if(depth===0){i++;break;}} }
  return src.slice(m.index,i);
}

/* 1. 版本 */
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML 版本注释');
ok(H.includes("const GAME_VERSION='3.1.4';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"),'自检版本断言');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode 69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.4";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.4'"),'MCP 版本');

/* 2. 结算显示难度 + 模式，移除百分比 */
ok(H.includes("const MODE_LABEL={calc:'心算',compare:'比大小',eq:'解方程',sys:'方程组'};"),'模式名映射');
ok(H.includes("'本次难度：'+(DIFF_CFG[currentDifficulty]||DIFF_CFG.hard).name+'模式 · '+(MODE_LABEL[currentMode]||'心算')+'模式'"),'结算同时显示难度与模式');
ok(H.includes('id="newRecordRow"')&&H.includes('新纪录！原最高分：'),'结算新纪录行');
ok(!H.includes('id="percentileRow"')&&!H.includes('id="progressRow"'),'结算百分比行/进度条已移除');
ok(!H.includes('超过了 <span id="percentile">'),'旧百分比文案已移除');
ok(!H.includes('结束可查看击败百分比'),'模式卡不再宣传击败百分比');
ok(H.includes('结束结算本局成绩'),'模式卡改为结算成绩');
ok(!H.includes('percentileRow.style.display'),'旧百分比显示逻辑已移除');
ok(H.includes("const recordRow=document.getElementById('newRecordRow');"),'结算读取新纪录行');
ok(H.includes("if(recordRow) recordRow.style.display=isNewRecord?'':'none';"),'按是否破纪录显示新纪录行');
ok(H.includes('prevBest.toLocaleString(\'zh-CN\')'),'旧最高分格式化显示');

/* 3. 个人最高分存储（沙箱执行真实函数） */
let src='';
const keyLine=js.match(/const BEST_SCORE_KEY='[^']+';/);
ok(!!keyLine,'最高分存储 key 存在'); if(keyLine) src+=keyLine[0]+'\n';
for(const fn of ['bestScoreKey','loadBestScores','bestScoreOf','saveBestScore']){
  const f=extractFn(js,fn); ok(!!f,'函数 '+fn); if(f) src+=f+'\n';
}
const store={},android={};
const ctx={Math,Number,String,JSON,Array,console,
  currentMode:'calc',currentDifficulty:'hard',
  window:{AndroidStore:{
    getHistory:k=>k in android?android[k]:null,
    setHistory:(k,v)=>{android[k]=String(v);}
  }},
  localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);}}};
ctx.window.AndroidStore.getHistory=ctx.window.AndroidStore.getHistory.bind(ctx.window.AndroidStore);
vm.createContext(ctx);vm.runInContext(src,ctx);
ok(ctx.bestScoreKey('calc','hard')==='calc_hard','key 模式_难度');
ok(ctx.bestScoreKey()==='calc_hard','key 默认当前模式/难度');
ok(ctx.bestScoreOf('calc','hard')===0,'无存档默认 0');
ctx.saveBestScore('calc','hard',1234);
ctx.saveBestScore('compare','normal',98765);
ok(ctx.bestScoreOf('calc','hard')===1234,'保存后读取 calc_hard');
ok(ctx.bestScoreOf('compare','normal')===98765,'按模式+难度隔离');
ok(ctx.bestScoreOf('calc','normal')===0,'未写入的组合仍为 0');
ctx.saveBestScore('calc','hard',1000);
ok(ctx.bestScoreOf('calc','hard')===1000,'可覆盖更低分（由调用方保证只升不降）');
ctx.saveBestScore('calc','hard',-5);
ok(ctx.bestScoreOf('calc','hard')===0,'负分钳制为 0');
ctx.saveBestScore('calc','hard',12.6);
ok(ctx.bestScoreOf('calc','hard')===13,'四舍五入');
ok(!!android.mathbrain_best_score_v1,'写入 AndroidStore 原生存储');
ok(!!store.mathbrain_best_score_v1,'写入 localStorage 兜底');
const parsed=JSON.parse(android.mathbrain_best_score_v1);
ok(parsed.calc_hard===13&&parsed.compare_normal===98765,'原生存储保留多组最高分');
store.mathbrain_best_score_v1='{bad json';
android.mathbrain_best_score_v1='{bad json';
ok(ctx.bestScoreOf('calc','hard')===0,'坏 JSON 安全回退');

/* 4. 新纪录特效 */
ok(H.includes('let bestScoreBeforeRun=0;')&&H.includes('let recordBroken=false;'),'本局最高分/触发标记');
ok(H.includes('bestScoreBeforeRun=bestScoreOf(currentMode,currentDifficulty);'),'开局读取最高分');
ok(H.includes('bestScoreBeforeRun=bestScoreOf(currentMode,currentDifficulty);recordBroken=false;'),'调试跳关同步最高分');
ok(H.includes('const brokeRecord=!recordBroken && bestScoreBeforeRun>0 && score>bestScoreBeforeRun;'),'破纪录判定（需有旧纪录且本局未触发）');
ok(H.includes("spawnStars(true);")&&H.includes("showMilestone('突破最高分！');"),'破纪录彩色星光+文案');
ok(H.includes("s.className='star-particle'+(rainbow?' rainbow':'');"),'星星支持彩色 class');
ok(H.includes("s.style.color='hsl('+hue+',100%,66%)';"),'每颗星星随机颜色');
ok(H.includes('.star-particle.rainbow{'),'彩色星光样式');
const idxRecord=H.indexOf('const brokeRecord=');
const idxMilestone=H.indexOf('else if(passed%10===0)');
ok(idxRecord>0&&idxMilestone>idxRecord,'破纪录判定在每10关特效之前（优先级更高）');
ok(H.includes("if(brokeRecord){")&&H.includes('}else if(passed%10===0){'),'同一题只触发一种特效');
ok(H.includes("if(finalScoreVal>prevBest) saveBestScore(currentMode,currentDifficulty,finalScoreVal);"),'结算落盘最高分');
ok(H.includes('const isNewRecord=prevBest>0 && finalScoreVal>prevBest;'),'首次游玩不误报新纪录');

/* 5. 秘境结算关卡号 */
ok(H.includes('id="secretResultLevel"'),'秘境结算关卡号 DOM');
ok(H.includes("rLevel:document.getElementById('secretResultLevel')"),'秘境结算引用');
ok(H.includes("sec.rLevel.textContent='第 '+s.level+' 关';"),'秘境结算写入关卡号');
ok(H.includes('.sr-level{'),'秘境关卡号样式');

/* 6. 普通模式宠物不可点击/高亮 */
ok(H.includes('pointer-events:none;-webkit-tap-highlight-color:transparent;'),'猫咪禁用指针与点击高亮');
ok(!H.includes('cursor:pointer;user-select:none;\n  animation:catBob'),'猫咪不再显示可点击光标');
ok(/\.cat-buddy\{[^}]*pointer-events:none/.test(H),'.cat-buddy 样式生效');

/* 7. BGM 生命周期 */
ok(H.includes("AudioSys.music('');                      // v3.1.4：游戏结束立即停 BGM"),'普通模式结束停 BGM');
ok(H.includes('resumeBgm(){'),'切屏恢复方法');
ok(H.includes("if(this.mode&&settings.music>0&&!this.bgmNode) this.startBgm();"),'恢复逻辑');
ok(H.includes("if(mode===this.mode && mode && this.bgmNode) return;"),'同模式但节点已停时允许重启，空模式强制停止');
ok(H.includes("else AudioSys.stopBgm();"),'切到后台停 BGM');
ok(H.includes("window.addEventListener('pagehide',()=>AudioSys.stopBgm());"),'页面卸载停 BGM');
ok(H.includes("AudioSys.ensure(); AudioSys.resumeBgm();"),'回到前台恢复 BGM');

/* 8. 克隆体渐变 id 去重（盾牌颜色） */
ok(H.includes('function uniqueCloneSvgIDs(markup){'),'克隆体 id 去重函数');
ok(H.includes('box.innerHTML=uniqueCloneSvgIDs(src.outerHTML);'),'克隆体使用去重后的 SVG');
ok(H.includes("markup.split('url(#'+id+')').join('url(#clone-'+id+')')"),'渐变引用同步改名');
ok((H.match(/id="ultShield"/g)||[]).length===1,'主勇士只保留一个 ultShield');
const uc=extractFn(js,'uniqueCloneSvgIDs'); ok(!!uc,'可抽取去重函数');
let ucSrc='';if(uc) ucSrc=uc+'\n';
const uctx={String,Array};vm.createContext(uctx);vm.runInContext(ucSrc,uctx);
const sample='<svg><defs><linearGradient id="ultArmor"></linearGradient><linearGradient id="ultShield"></linearGradient></defs>'+
  '<path fill="url(#ultArmor)"/><path fill="url(#ultShield)"/></svg>';
const out=uctx.uniqueCloneSvgIDs(sample);
ok(out.includes('id="clone-ultArmor"')&&out.includes('id="clone-ultShield"'),'克隆体 id 加前缀');
ok(out.includes('fill="url(#clone-ultArmor)"')&&out.includes('fill="url(#clone-ultShield)"'),'克隆体引用同步加前缀');
ok(!out.includes('id="ultArmor"')&&!out.includes('id="ultShield"'),'克隆体不再保留原 id');

console.log('v3.1.4 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
