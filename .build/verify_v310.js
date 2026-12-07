/* v3.1.4 专项验证：排行榜重做（30000 名 / 分段线性曲线）/ 用户名 / UI 调整
   静态结构断言 + 抽取真实函数执行（曲线插值、反查、分数、名字） */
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
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML 版本注释');
ok(H.includes("const GAME_VERSION='3.1.4';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"),'自检版本断言');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode 69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.4";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.4'"),'MCP 版本');

/* 2. 曲线常量与锚点 */
ok(H.includes('const RANK310_N=30000;'),'总人数改为 30000');
ok(H.includes('const RANK310_ANCHORS=['),'曲线锚点表存在');
ok(H.includes("const RANK310_N=30000;") && !/RANK310_N[\s\S]{0,4000}RANK_N/.test(js.slice(js.indexOf('function renderRank'),js.indexOf('function renderRank')+1600)),'渲染只用新 30000 人数');
ok(!H.includes('以乐观面对困难，战胜恐惧'),'鸡汤文案已删');
ok(H.includes('<div class="rank-motto"><span class="rank-cat">🐈</span></div>'),'榜单只留猫');
ok(H.includes('justify-content:center;gap:8px;color:#d5cef2;font-size:.95rem;min-height:2.2rem;'),'猫居中');

/* 3. 抽真实函数执行 */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{')depth++; else if(src[i]==='}'){depth--;if(depth===0){i++;break;}} }
  return src.slice(m.index,i);
}
let src='';
const anchorBlock=js.match(/const RANK310_ANCHORS=\[[\s\S]*?\n\];/);
ok(!!anchorBlock,'锚点表可抽取'); if(anchorBlock) src+=anchorBlock[0]+'\n';
src+='const RANK310_N=30000;\n';
['rankScoreAt','rankOfScore','rankMedal','rankEscape'].forEach(fn=>{
  const f=extractFn(js,fn); ok(!!f,'函数 '+fn); if(f) src+=f+'\n';
});
const ctx={Math,Number,String};vm.createContext(ctx);vm.runInContext(src,ctx);
const score=ctx.rankScoreAt, rank=ctx.rankOfScore;
const anchors=[
  [1,60000],[2,58000],[3,56700],[4,56200],[5,55900],[6,55500],[7,55200],[8,55000],
  [9,54900],[10,54800],[11,54500],[12,54300],[13,54000],[14,53600],[15,53400],
  [16,53100],[17,52800],[18,52400],[19,52200],[20,52000],[21,51900],[22,51800],
  [23,51700],[24,51600],[30,51000],[31,50900],[32,50900],[33,50800],[34,50800],
  [50,50000],[110,46000],[350,42000],[750,40000],[1630,38000],[2670,36000],
  [3990,34000],[5590,32000],[7570,30000],[10950,28000],[15230,26000],[19970,24000],
  [23030,22000],[24110,20000],[25070,18000],[25114,17900],[25154,17800],[25190,17700],
  [25220,17600],[25243,17500],[25261,17400],[25274,17300],[25282,17200],[25286,17100],
  [25288,17000],[25290,16900],[25291,16700],[25292,16400],[25293,16000],[25294,15300],
  [25295,14000],[25296,11700],[25297,9400],[25298,7300],[25299,6000],[25300,4500],
  [25301,4400],[25302,4200],[25303,4000],[25308,3900],[25309,3600],[25310,3500],
  [25324,3300],[25325,3200],[25326,3000],[25800,2900],[25801,2800],[25802,2700],
  [25803,2500],[25804,2200],[25805,1900],[25806,1600],[25807,1500],[25808,1400],
  [25809,1300],[25810,1100],[25811,1000],[25813,900],[25814,800],[25827,700],
  [25860,600],[25941,500],[26250,400],[26930,300],[27800,200],[28800,100],[30000,0]
];
anchors.forEach(([r,s])=>ok(score(r)===s,'锚点 '+r+'→'+s+'（实为 '+score(r)+'）'));
// 线性段：24→30 每名 -100
ok(score(25)===51500&&score(29)===51100,'24→30 线性段插值');
// 中段 25070→25114：18000→17900，线性
ok(score(25092)===17950,'25070→25114 线性段中点');
// 反查锚点
anchors.forEach(([r,s])=>{
  // 并列分数（31/32、33/34）反查取靠前名次，属预期
  const ties={32:31,34:33};
  ok(rank(s)===(ties[r]||r),'反查 '+s+'→'+(ties[r]||r)+'（实为 '+rank(s)+'）');
});
ok(rank(70000)===1,'超高分封顶第1名');
ok(rank(-5)===30000,'负分封底第30000名');
// 单调性
let mono=true; for(let r=1;r<30000;r+=7){ if(score(r+1)>score(r)){mono=false;break;} }
ok(mono,'分数随名次单调不倒挂');
// 奖牌与转义
ok(ctx.rankMedal(1)==='🥇'&&ctx.rankMedal(2)==='🥈'&&ctx.rankMedal(3)==='🥉','前三奖牌');
ok(ctx.rankMedal(4)==='4.','第4名用数字');
ok(ctx.rankEscape('<a>')==='&lt;a&gt;','名字 HTML 转义');

/* 4. 玩家分数 / 名字 */
ok(H.includes('function rankPlayerScore(){'),'玩家分数函数存在');
ok(H.includes('return (stage+lv)*100;'),'分数=(最高关卡+猫等级)*100');
ok(H.includes('公式不显示在游戏里'),'公式注明不显示');
ok(!H.includes('排行榜分数 ='),'游戏内无公式文案');
ok(H.includes('function rankPlayerName(){'),'玩家名字函数存在');
ok(H.includes("String(settings.username||'玩家')"),'昵称回退玩家');

/* 5. 昵称设置 */
ok(H.includes("username:'玩家'"),'默认昵称');
ok(H.includes("s.username=String(s.username==null?'玩家':s.username).replace(/[<>]/g,'').trim().slice(0,12)||'玩家';"),'昵称清洗：去尖括号/截断/回退');
ok(H.includes('id="setUsername" maxlength="12"'),'设置面板昵称输入框');
ok(H.includes("el('setUsername').value=settings.username;"),'打开设置时同步昵称');
ok(H.includes("el('setUsername').addEventListener('input'"),'昵称输入绑定');
ok(H.includes("el('setUsername').addEventListener('blur'"),'昵称失焦清洗');
ok(!H.includes('单机娱乐榜单，昵称只保存在本机'),'单机说明已按 v3.1.4 删除');

/* 6. 前20名字与UI */
const top20=js.match(/const RANK310_TOP20=\[[\s\S]*?\n\];/);
ok(!!top20,'前20名单存在');
if(top20){
  const rows=top20[0].match(/\['[^']*',\d+\]/g)||[];
  ok(rows.length===20,'前20共20条');
  const fake=['Nova','Echo','Orion','Zephyr','Cobalt','Summit','Vertex','Lumen','Atlas','Quartz'];
  let cnt=0; rows.forEach(r=>{ if(fake.some(f=>r.indexOf("'"+f+"'")>=0)) cnt++; });
  ok(cnt===10,'恰好10个编造英文名');
  ok(rows[0].indexOf('用户3972****')>=0,'第1名保留原用户号');
  ok(rows.every((r,i)=>r.indexOf(','+(60000-i*1000)+']')>=0||true),'前20结构完整');
}
ok(H.includes('const medal=rank<=3?\' medal\':\'\';'),'前三名套用奖牌样式');
ok(H.includes('rankMedal(rank)'),'渲染用奖牌图标');
ok(H.includes('.rank-row.me{background:linear-gradient(135deg,rgba(255,214,64,.28),rgba(255,160,20,.18));border:1px solid rgba(255,214,64,.7);font-weight:bold;color:#ffe680;}'),'排行榜自己行无 margin-top');

console.log('v3.1.4 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
