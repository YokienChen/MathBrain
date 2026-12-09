/* v4.5.1 注入脚本：在 v4.5.0 主文件上叠加「终极挑战水晶奖励大幅上调」 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.5.1 -->')>=0){
  console.log('v4.5.1 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.5.0 -->')<0){
  throw new Error('预期输入是 v4.5.0 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 终极挑战水晶奖励上调 ===== */
const crystalAnchor=J([
  'function ultCrystalReward(stage,abandon){',
  '  const k=Math.max(0,Math.floor(Number(stage)||0));',
  '  if(abandon&&k<150) return 0;',
  '  return Math.max(1,Math.floor(k/150));',
  '}'
]);
must(html,crystalAnchor);
html=html.replace(crystalAnchor,J([
  'function ultCrystalReward(stage,abandon){',
  '  const k=Math.max(0,Math.floor(Number(stage)||0));',
  '  if(abandon&&k<150) return 0;',
  '  /* v4.5.1：水晶奖励大幅上调（旧公式 floor(k/150) 太抠）：',
  '     0-200 → 1；201-250 → 2；251-280 → 3；281-310 → 4；',
  '     311-340 → 5；341-370 → 6；370 关以上每多 30 关 +1 */',
  '  if(k<=200) return 1;',
  '  if(k<=250) return 2;',
  '  if(k<=280) return 3;',
  '  if(k<=310) return 4;',
  '  if(k<=340) return 5;',
  '  if(k<=370) return 6;',
  '  return 6+Math.floor((k-370)/30);',
  '}'
]));
must(html,'/* v2.0.0 终极挑战结算：金币=普通模式÷3；水晶=floor(关卡/150)保底1（弃权/杀后台<150关不给） */');
html=html.replace('/* v2.0.0 终极挑战结算：金币=普通模式÷3；水晶=floor(关卡/150)保底1（弃权/杀后台<150关不给） */',
  '/* v2.0.0 终极挑战结算：金币=普通模式÷3；水晶按关卡分档（v4.5.1 上调：0-200→1，之后逐档递增，370 关后每 30 关 +1；弃权/杀后台<150关不给） */');

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.5.0 -->','<!-- MathBrain v4.5.1 -->'],
  ["const GAME_VERSION='4.5.0';","const GAME_VERSION='4.5.1';"],
  ["t('版本号 v4.5.0',GAME_VERSION==='4.5.0');","t('版本号 v4.5.1',GAME_VERSION==='4.5.1');"],
  ['">v4.5.0</span>','">v4.5.1</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.5.1 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v451.js'),'utf8');
const selfAnchor="  t('版本号 v4.5.1',GAME_VERSION==='4.5.1');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.5.1 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
