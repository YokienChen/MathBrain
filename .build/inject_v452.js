/* v4.5.2 注入脚本：在 v4.5.1 主文件上叠加「终极挑战灼烧伤害随同题时间递增」
   —— 萌新算不动时对面灼烧太低，"死也死不掉"卡关折磨；答错扣血不受影响 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.5.2 -->')>=0){
  console.log('v4.5.2 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.5.1 -->')<0){
  throw new Error('预期输入是 v4.5.1 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== 终极挑战：基础灼烧伤害随同题出现时间递增 ===== */
const dpsAnchor=J([
  'function ultCurrentDps(s){',
  '  if(!s||s.lockedQuestion) return 0;',
  '  const raw=5*(1+ultEffectiveBonus(s)/100);',
  '  const reduce=ultHas(s,\'summer\')?summerReduce(ultLv(s,\'summer\')):0;',
  '  return Math.max(0,raw-reduce);',
  '}'
]);
must(html,dpsAnchor);
html=html.replace(dpsAnchor,J([
  '/* v4.5.2：同一道题出现超过 20 秒后，基础灼烧伤害按 10 秒一档 ×1.5 递增',
  '   （21-30s ×1.5、31-40s ×2.25、41-50s ×3.375……依此类推），',
  '   萌新真算不动时不会再"卡着又死不掉"；只放大基础灼烧，答错扣血不受影响 */',
  'function ultBurnTimeMult(qAge){',
  '  const t=Number(qAge)||0;',
  '  if(t<=20) return 1;',
  '  return Math.pow(1.5,Math.ceil((t-20)/10));',
  '}',
  'function ultCurrentDps(s){',
  '  if(!s||s.lockedQuestion) return 0;',
  '  const raw=5*(1+ultEffectiveBonus(s)/100);',
  '  const qAge=(s.q&&s.q.qStart>0)?(Date.now()-s.q.qStart)/1000:0;',
  '  const mult=ultBurnTimeMult(qAge);',
  '  const reduce=ultHas(s,\'summer\')?summerReduce(ultLv(s,\'summer\')):0;',
  '  return Math.max(0,raw*mult-reduce);',
  '}'
]));

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.5.1 -->','<!-- MathBrain v4.5.2 -->'],
  ["const GAME_VERSION='4.5.1';","const GAME_VERSION='4.5.2';"],
  ["t('版本号 v4.5.1',GAME_VERSION==='4.5.1');","t('版本号 v4.5.2',GAME_VERSION==='4.5.2');"],
  ['">v4.5.1</span>','">v4.5.2</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.5.2 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v452.js'),'utf8');
const selfAnchor="  t('版本号 v4.5.2',GAME_VERSION==='4.5.2');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.5.2 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
