/* v4.6.3 注入脚本：火焰题提示改秘境式（只透露答案某位，不再送另一个因数）+ 选关页/试炼页 94vw 出界修复 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.3 -->')>=0){
  console.log('v4.6.3 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.6.2 -->')<0){
  throw new Error('预期输入是 v4.6.2 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.6.2 -->','<!-- MathBrain v4.6.3 -->'],
  ["const GAME_VERSION='4.6.2';","const GAME_VERSION='4.6.3';"],
  ["t('版本号 v4.6.2',GAME_VERSION==='4.6.2');","t('版本号 v4.6.3',GAME_VERSION==='4.6.3');"],
  ["t('v4.6.2 版本号',GAME_VERSION==='4.6.2');","t('v4.6.3 版本号',GAME_VERSION==='4.6.3');"],
  ['">v4.6.2</span>','">v4.6.3</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.6.3 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v463.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('版本号 v4.6.3',GAME_VERSION==='4.6.3');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.3 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
