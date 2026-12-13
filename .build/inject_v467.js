/* v4.6.7 注入脚本：
   ① 试炼重根判错修复（trial_module.js 源头已改）
   ② 两仪归元普通/困难/大师改构造式（trial_module.js 源头已改，修"标准答案错误率 86%~99%"）
   ③ 简单/普通保底金币热身比例发放（本脚本改 calcCoinsEarned + 两处结算调用）
   本脚本负责：版本号推进 + 金币补算改造 + 追加自检 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.7 -->')>=0){
  console.log('v4.6.7 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.6.6 -->')<0){
  throw new Error('预期输入是 v4.6.6 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.6.6 -->','<!-- MathBrain v4.6.7 -->'],
  ["const GAME_VERSION='4.6.6';","const GAME_VERSION='4.6.7';"],
  ["t('版本号 v4.6.6',GAME_VERSION==='4.6.6');","t('版本号 v4.6.7',GAME_VERSION==='4.6.7');"],
  ["t('v4.6.6 版本号',GAME_VERSION==='4.6.6');","t('v4.6.7 版本号',GAME_VERSION==='4.6.7');"],
  ['">v4.6.6</span>','">v4.6.7</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== ③ 保底金币热身比例发放 ===== */
const SIG_OLD='function calcCoinsEarned(reached,start,difficulty){';
const SIG_NEW='function calcCoinsEarned(reached,start,difficulty,answered){   // v4.6.7：answered=本局已完成题数（热身比例发放保底用）';
must(html,SIG_OLD);
html=html.replace(SIG_OLD,SIG_NEW);

const BD_OLD=J([
  '    c+=Math.min(150,prev);',
  '    return c;'
]);
const BD_NEW=J([
  '    /* v4.6.7：保底金币要打完热身才全额到手——热身（普通 40 题 / 简单 80 题）没结束就',
  '    结束本局（退出或阵亡），保底只按 完成题数÷热身总题数 发放；打完热身/未传 answered 全额 */',
  '    let bd=Math.min(150,prev);',
  '    if(answered!=null){',
  '      const wu=(DIFF_CFG[difficulty]||DIFF_CFG.hard).warmup;',
  '      if(wu>0&&answered<wu) bd=Math.round(bd*answered/wu);',
  '    }',
  '    c+=bd;',
  '    return c;'
]);
must(html,BD_OLD);
html=html.replace(BD_OLD,BD_NEW);

const CALL_OLD='const earned=calcCoinsEarned(reached,startStage,currentDifficulty);';
const CALL_NEW='const earned=calcCoinsEarned(reached,startStage,currentDifficulty,Math.max(0,reached-startStage));   // v4.6.7：传已完成题数';
const nCall=html.split(CALL_OLD).length-1;
if(nCall!==2) throw new Error('结算调用锚点数量异常('+nCall+')');
html=html.split(CALL_OLD).join(CALL_NEW);

/* ===== 内置自检追加 v4.6.7 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v467.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('版本号 v4.6.7',GAME_VERSION==='4.6.7');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.7 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
