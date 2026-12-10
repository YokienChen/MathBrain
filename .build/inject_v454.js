/* v4.5.4 注入脚本：在 v4.5.2 主文件上叠加（跳过另一会话签错的 v4.5.3）
   ① 一般模式答题超时不再扣分：超过 20 秒一律按 20 秒计
   ② 修暂停罚血逆天 bug：扣 250 改按"当前血量"，暂停中挨的刀不再被快照吞掉 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.5.4 -->')>=0){
  console.log('v4.5.4 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.5.2 -->')<0){
  throw new Error('预期输入是 v4.5.2 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== ① 一般模式：答题速度系数抽成函数，超 20 秒按 20 秒计 ===== */
const judgeAnchor=J(['/* ================= 判题 ================= */']);
must(html,judgeAnchor);
html=html.replace(judgeAnchor,J([
  '/* ================= 判题 ================= */',
  '/* v4.5.4：答题速度系数——超过 20 秒一律按 20 秒计（c 保底 1），',
  '   慢题不再得 0 分 / 倒扣分（旧公式 elapsed=30 时 c=-1 会负分） */',
  'function speedCoef(elapsed){',
  '  const t=Math.min(Number(elapsed)||0,20);',
  '  return Math.ceil((5-t*0.2)*10)/10;',
  '}'
]));
const coefAnchor=J([
  '    const c=Math.ceil((5-elapsed*0.2)*10)/10;',
  '    score+=Math.ceil(a*b*c);'
]);
must(html,coefAnchor);
html=html.replace(coefAnchor,J([
  '    const c=speedCoef(elapsed);',
  '    score+=Math.ceil(a*b*c);'
]));

/* ===== ② 秘境暂停罚血：按当前血量扣 250 ===== */
const secAnchor='    if(s.pauseLifeBefore>=10) s.playerHP=Math.max(10,s.pauseLifeBefore-250);';
must(html,secAnchor);
html=html.replace(secAnchor,J([
  '    /* v4.5.4：暂停罚血按"当前血量"扣 250。旧版用暂停瞬间快照 pauseLifeBefore，',
  '       暂停中挨的刀不算数——-640 后继续反而 +390 的逆天 bug 就是它 */',
  '    if(s.playerHP>=10) s.playerHP=Math.max(10,s.playerHP-250);'
]));

/* ===== ②b 普通模式同款隐患：恢复快照改当前血量 ===== */
const normAnchor=J([
  '    const beforePct=pauseLifeBefore/MAX_LIFE*100;',
  '    if(beforePct>=1){',
  '      const pct=Math.min(25,0.125*currentStage);',
  '      life=Math.max(MAX_LIFE*0.01,pauseLifeBefore-MAX_LIFE*pct/100);'
]);
must(html,normAnchor);
html=html.replace(normAnchor,J([
  '    const beforePct=life/MAX_LIFE*100;',
  '    if(beforePct>=1){',
  '      const pct=Math.min(25,0.125*currentStage);',
  '      life=Math.max(MAX_LIFE*0.01,life-MAX_LIFE*pct/100);'
]));

/* ===== 版本号（4.5.2 → 4.5.4，跳过 4.5.3） ===== */
const VER=[
  ['<!-- MathBrain v4.5.2 -->','<!-- MathBrain v4.5.4 -->'],
  ["const GAME_VERSION='4.5.2';","const GAME_VERSION='4.5.4';"],
  ["t('版本号 v4.5.2',GAME_VERSION==='4.5.2');","t('版本号 v4.5.4',GAME_VERSION==='4.5.4');"],
  ['">v4.5.2</span>','">v4.5.4</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.5.4 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v454.js'),'utf8');
const selfAnchor="  t('版本号 v4.5.4',GAME_VERSION==='4.5.4');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.5.4 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
