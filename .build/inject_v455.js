/* v4.5.5 注入脚本：在 v4.5.4 主文件上叠加
   ① 修开局热身被缓冲带覆盖：热身期内不套缓冲带（旧版缓冲带按原始显示关判定，
      简单 800 起步时显示 786-815 全落在"内容 70/80 边界"缓冲带里，
      前十题被强制抽成 71-90 关的高难乘法，816 之后才恢复热身曲线）
   ② 金币：起点之前的关卡不再一分不得——按同价补算但封顶 150 */
const fs=require('fs');
const path=require('path');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
const MAIN=path.join(root,'数学_升级版.html');
const B=path.join(root,'.build');

let html=fs.readFileSync(MAIN,'utf8');
if(html.indexOf('<!-- MathBrain v4.5.5 -->')>=0){
  console.log('v4.5.5 已注入过，跳过。');
  process.exit(0);
}
if(html.indexOf('<!-- MathBrain v4.5.4 -->')<0){
  throw new Error('预期输入是 v4.5.4 主文件，当前版本锚点不存在');
}
const NL=(html.indexOf('\r\n')>=0)?'\r\n':'\n';
function must(hay,needle){
  const n=hay.split(needle).length-1;
  if(n!==1) throw new Error('锚点数量异常('+n+'): '+needle);
}
function J(lines){ return lines.join(NL); }

/* ===== ① 热身期跳过缓冲带（calc 与 compare 两个分支） ===== */
const skipNote=[
  '    /* v4.5.5：热身期内不套缓冲带——缓冲带按原始显示关判定，会把热身题',
  '       强制抽成边界两侧的高难内容（如简单 800 起步前十题全是 71-90 关乘法） */',
  '    dStage=(ws===currentStage)?bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS):baseStage;'
].join(NL);
must(html,'    dStage=bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS);');
html=html.replace('    dStage=bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS);',skipNote);
must(html,'    dStage=bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS);');
html=html.replace('    dStage=bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS);',
  '    dStage=(ws===currentStage)?bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS):baseStage;   // v4.5.5：热身期不套缓冲带');

/* ===== ② 金币：起点之前按同价补算，封顶 150 ===== */
const coinAnchor=J([
  '    for(let L=lo;L<=hi;L++) c+=(difficulty===\'easy\')?(L<=200?2:1):(L<=60?3:2);',
  '    return c;'
]);
must(html,coinAnchor);
html=html.replace(coinAnchor,J([
  '    for(let L=lo;L<=hi;L++) c+=(difficulty===\'easy\')?(L<=200?2:1):(L<=60?3:2);',
  '    /* v4.5.5：起点之前的关卡不再一分不得——按同价补算但封顶 150，',
  '    拯救高起点玩家又防刷（低起点玩家 prev=0 完全不受影响） */',
  '    let prev=0;',
  '    for(let L=1;L<lo;L++) prev+=(difficulty===\'easy\')?(L<=200?2:1):(L<=60?3:2);',
  '    c+=Math.min(150,prev);',
  '    return c;'
]));

/* ===== 版本号 ===== */
const VER=[
  ['<!-- MathBrain v4.5.4 -->','<!-- MathBrain v4.5.5 -->'],
  ["const GAME_VERSION='4.5.4';","const GAME_VERSION='4.5.5';"],
  ["t('版本号 v4.5.4',GAME_VERSION==='4.5.4');","t('版本号 v4.5.5',GAME_VERSION==='4.5.5');"],
  ['">v4.5.4</span>','">v4.5.5</span>']
];
VER.forEach(([a,b])=>{
  if(html.indexOf(a)<0) throw new Error('版本锚点缺失: '+a);
  html=html.split(a).join(b);
});

/* ===== 内置自检追加 v4.5.5 断言 ===== */
const selfTest=fs.readFileSync(path.join(B,'selftest_v455.js'),'utf8');
const selfAnchor="  t('版本号 v4.5.5',GAME_VERSION==='4.5.5');";
must(html,selfAnchor);
html=html.replace(selfAnchor,selfAnchor+String.fromCharCode(10)+selfTest);

fs.writeFileSync(MAIN,html,'utf8');
console.log('v4.5.5 注入完成，文件大小',(html.length/1048576).toFixed(2),'MB');
