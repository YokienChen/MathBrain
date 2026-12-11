/* v4.6.6 注入脚本：两仪归元地狱难度构造式出题（修 69% 固定兜底题 + 偶现两行一模一样）
   （结构性改动在 trial_module.js 源头完成，本脚本只推版本号 + 追加自检） */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.6 -->')>=0){
  console.log('v4.6.6 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.6.5 -->')<0){
  throw new Error('预期输入是 v4.6.5 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.6.5 -->','<!-- MathBrain v4.6.6 -->'],
  ["const GAME_VERSION='4.6.5';","const GAME_VERSION='4.6.6';"],
  ["t('版本号 v4.6.5',GAME_VERSION==='4.6.5');","t('版本号 v4.6.6',GAME_VERSION==='4.6.6');"],
  ["t('v4.6.5 版本号',GAME_VERSION==='4.6.5');","t('v4.6.6 版本号',GAME_VERSION==='4.6.6');"],
  ['">v4.6.5</span>','">v4.6.6</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.6.6 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v466.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('版本号 v4.6.6',GAME_VERSION==='4.6.6');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.6 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
