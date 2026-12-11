/* v4.6.5 注入脚本：计分小数余量补齐（15 题满分恰 1010000） + 高光卡片延迟到特效结束后弹出
   （结构性改动都在 trial_module.js 源头完成，本脚本只推版本号 + 追加自检） */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.5 -->')>=0){
  console.log('v4.6.5 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.6.4 -->')<0){
  throw new Error('预期输入是 v4.6.4 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.6.4 -->','<!-- MathBrain v4.6.5 -->'],
  ["const GAME_VERSION='4.6.4';","const GAME_VERSION='4.6.5';"],
  ["t('版本号 v4.6.4',GAME_VERSION==='4.6.4');","t('版本号 v4.6.5',GAME_VERSION==='4.6.5');"],
  ["t('v4.6.4 版本号',GAME_VERSION==='4.6.4');","t('v4.6.5 版本号',GAME_VERSION==='4.6.5');"],
  ['">v4.6.4</span>','">v4.6.5</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.6.5 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v465.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('版本号 v4.6.5',GAME_VERSION==='4.6.5');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.5 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
