/* v4.6.1 注入脚本：修复神仙试炼入口点不进去（Trial.init 未在启动序列调用） */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.6.1 -->')>=0){
  console.log('v4.6.1 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.6.0 -->')<0){
  throw new Error('预期输入是 v4.6.0 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 核心修复：Trial.init() 必须在模块定义之后调用（const TDZ，放在启动序列会崩） ===== */
const initAnchor='window.Trial=Trial;';
must(html,initAnchor);
html=html.replace(initAnchor,J([
  initAnchor,
  'Trial.init();   // v4.6.1 修复：神仙试炼入口/返回/结算按钮绑定（此前漏调导致入口点不进去）'
]));

/* ===== 修复2：选关页「← 返回」应回主菜单（原绑 backHome 等于留在原地出不去） ===== */
const backBtnAnchor="if(back) back.addEventListener('click',backHome);";
must(html,backBtnAnchor);
html=html.replace(backBtnAnchor,"if(back) back.addEventListener('click',backStart);   // v4.6.1 修复：选关页返回→主菜单");

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.6.0 -->','<!-- MathBrain v4.6.1 -->'],
  ["const GAME_VERSION='4.6.0';","const GAME_VERSION='4.6.1';"],
  ["t('版本号 v4.6.0',GAME_VERSION==='4.6.0');","t('版本号 v4.6.1',GAME_VERSION==='4.6.1');"],
  ["t('v4.6.0 版本号',GAME_VERSION==='4.6.0');","t('v4.6.1 版本号',GAME_VERSION==='4.6.1');"],
  ['">v4.6.0</span>','">v4.6.1</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.6.1 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v461.js'),'utf8').replace(/\r\n/g,'\n');
const selfAnchor="  t('v4.6.1 版本号',GAME_VERSION==='4.6.1');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.6.1 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
