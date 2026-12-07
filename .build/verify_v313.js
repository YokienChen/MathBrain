/* v3.1.4 专项验证：排行榜前 20 插队不重复 + 黄牌警告数值削弱
   静态结构断言 + 抽取真实函数在沙箱里渲染排行榜并逐行校验。 */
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

/* 1. 版本 */
ok(html.includes('<!-- MathBrain v3.1.5 -->'),'HTML 版本注释');
ok(H.includes("const GAME_VERSION='3.1.5';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.5',GAME_VERSION==='3.1.5');"),'自检版本断言');
ok(/versionCode\s+70/.test(gradle),'Gradle versionCode 70');
ok(/versionName\s+"3\.1\.5"/.test(gradle),'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.5";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.5'"),'MCP 版本');

/* 工具：按花括号配平抽取真实函数 */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{')depth++; else if(src[i]==='}'){depth--;if(depth===0){i++;break;}} }
  return src.slice(m.index,i);
}

/* 2. 黄牌数值曲线 */
let autumnSrc='';
const autumnFn=extractFn(js,'autumnRate');
ok(!!autumnFn,'autumnRate 可抽取');
if(autumnFn) autumnSrc=autumnFn+'\n';
const ac={Math,Number};vm.createContext(ac);vm.runInContext(autumnSrc,ac);
const a=ac.autumnRate;
ok(Math.abs(a(1)-6.2)<1e-9,'黄牌 1 级 6.2%（低等级不变）');
ok(Math.abs(a(10)-8)<1e-9,'黄牌 10 级 8%');
ok(Math.abs(a(11)-9.35)<1e-9,'黄牌 11 级 9.35%（中段平滑下调）');
ok(Math.abs(a(29)-33.65)<1e-9,'黄牌 29 级 33.65%');
ok(Math.abs(a(30)-35)<1e-9,'黄牌 30 级 35%（原 50%）');
ok(Math.abs(a(31)-35.15)<1e-9,'黄牌 31 级 35.15%');
ok(Math.abs(a(40)-36.5)<1e-9,'黄牌 40 级 36.5%');
ok(Math.abs(a(100)-45.5)<1e-9,'黄牌 100 级 45.5%');
let aMono=true; for(let L=1;L<200;L++) if(a(L+1)<=a(L)) aMono=false;
ok(aMono,'黄牌倍率随等级严格递增');
ok(!H.includes('return 50+0.25*(L-30);'),'旧的 30 级 50%/每级 0.25% 已移除');
ok(!H.includes('return 8+2.1*(L-10);'),'旧的 11-29 级 2.1%/级 已移除');
ok(H.includes('return 35+0.15*(L-30);'),'后期每级 +0.15% 已写入');
ok(H.includes("'黄条 = 蓝条的 '+autumnRate(L).toFixed(2)+'%，蓄满锁血 1 题'"),'技能详情显示实时倍率');

/* 3. 排行榜渲染：抽取真实 renderRank + 依赖，注入假 DOM */
let src='';
const anchorBlock=js.match(/const RANK310_ANCHORS=\[[\s\S]*?\n\];/);
const topBlock=js.match(/const RANK310_TOP20=\[[\s\S]*?\n\];/);
ok(!!anchorBlock&&!!topBlock,'榜单常量可抽取');
if(anchorBlock) src+=anchorBlock[0]+'\n';
if(topBlock) src+=topBlock[0]+'\n';
src+='const RANK310_N=30000;\n';
for(const fn of ['rankScoreAt','rankOfScore','rankMedal','rankEscape','renderRank']){
  const f=extractFn(js,fn); ok(!!f,'函数 '+fn); if(f) src+=f+'\n';
}
const box={innerHTML:''};
const ctx={Math,Number,String,Array,document:{getElementById:id=>id==='rankList'?box:null},
  rankPlayerScore:()=>ctx.__score, rankPlayerName:()=>ctx.__name};
vm.createContext(ctx);vm.runInContext(src,ctx);
function render(score){
  ctx.__score=score; ctx.__name='玩家';
  box.innerHTML=''; ctx.renderRank();
  const rows=[...box.innerHTML.matchAll(/<div class="rank-row( me)?"><span class="rk-idx( medal)?">([^<]+)<\/span>(?:<span class="rk-pct">([^<]+)<\/span>)?<span class="rk-uid">([^<]+)<\/span><span class="rk-mood">([^<]+)<\/span><\/div>/g)]
    .map(m=>({me:!!m[1],idx:m[3],pct:m[4]||'',name:m[5],score:m[6]}));
  return {rows,rank:ctx.rankOfScore(score)};
}
function checkList(score,expectRank,label){
  const {rows,rank}=render(score);
  ok(rank===expectRank,label+' 名次='+expectRank+'（实为 '+rank+'）');
  const expectedCount=expectRank<=20?20:21;
  ok(rows.length===expectedCount,label+' 行数='+expectedCount+'（实为 '+rows.length+'）');
  const idxs=rows.map(r=>r.idx);
  const want=Array.from({length:Math.min(expectedCount,20)},(_,i)=>ctx.rankMedal(i+1));
  if(expectRank>20) want.push(ctx.rankMedal(expectRank));
  ok(JSON.stringify(idxs)===JSON.stringify(want),label+' 名次连续且唯一：'+idxs.join(','));
  const me=rows.filter(r=>r.me);
  ok(me.length===1,label+' 恰好一行“我”');
  if(me.length===1) ok(me[0].idx===ctx.rankMedal(expectRank),label+' “我”占第 '+expectRank+' 名');
  ok(rows.filter(r=>r.idx==='🥇').length===1,label+' 只有一个🥇');
  ok(rows.filter(r=>r.pct).length===1,label+' 只有“我”显示超过百分比');
  return rows;
}
const r1=checkList(130100,1,'130100 分');
ok(r1[0].name==='玩家'&&r1[0].score==='130,100','130100 第一行是玩家自己');
ok(r1[1].name==='用户3972****'&&r1[1].score==='60,000','原第1名被顶到第2名');
ok(r1[1].idx==='🥈'&&r1[2].idx==='🥉','原第2/3名顺延为银/铜');
ok(r1[19].name==='用户2580****'&&r1[19].score==='52,200','原第19名成为第20名');
ok(!r1.some(r=>r.name==='Pulse'),'原第20名 Pulse 被顶出列表');
ok(r1[0].pct==='(超过99.99%)','超过百分比显示');

const r4=checkList(56200,4,'56200 分');
ok(r4[0].name==='用户3972****'&&r4[3].name==='玩家'&&r4[4].name==='用户3123****','第4名插队：前面不动，原第4名顺延');
ok(r4[3].idx==='4.','第4名不再套奖牌');

const r20=checkList(52000,20,'52000 分');
ok(r20[19].name==='玩家'&&r20[19].score==='52,000','玩家正好第20名占据末位');
ok(!r20.some(r=>r.name==='Pulse'),'玩家第20名时原第20名被顶出');

const r21=checkList(51900,21,'51900 分');
ok(r21[19].name==='Pulse'&&r21[19].score==='52,000','20 名开外原榜单完整');
ok(r21[20].name==='玩家'&&r21[20].idx==='21.','玩家在 20 名外追加在自己名次');

const rOut=checkList(0,30000,'0 分');
ok(rOut[rOut.length-1]&&rOut[rOut.length-1].me&&rOut[rOut.length-1].idx==='30000.','榜尾玩家行存在');

/* 4. 修复点源码结构 */
ok(H.includes('const idx=rank<myRank?rank-1:rank-2;'),'插队后原榜单整体后移一位');
ok(H.includes('if(rank===myRank){ html+=row(rank,myName,myScore,true); continue; }'),'玩家占自己的名次');
ok(H.includes('if(myRank>RANK310_TOP20.length) html+=row(myRank,myName,myScore,true);'),'20 名外仍追加玩家行');
ok(!H.includes('if(!inserted'),'旧的“插入但不顶掉”逻辑已移除');

console.log('v3.1.4 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
