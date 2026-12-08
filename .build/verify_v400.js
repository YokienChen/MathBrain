/* v4.0.0 / v4.0.1 / v4.0.8 排位战专项验证
   覆盖：段位表/奖杯临界点/对手速率 k/各段题目范围与答案正确性/公式与 UI 结构/版本同步 */
const fs=require('fs'), path=require('path'), vm=require('vm');
const root=path.resolve(__dirname,'..');
let pass=0,fail=0;
function ok(c,m){ if(c){pass++;} else {fail++;console.log('FAIL:',m);} }
const html=fs.readFileSync(root+'/数学_升级版.html','utf8');
const H=html.replace(/\r/g,'');
const gradle=fs.readFileSync(root+'/.build/app/app/build.gradle','utf8');
const bridge=fs.readFileSync(root+'/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'/.build/mcp/server.js','utf8');
const release=fs.readFileSync(root+'/.build/app/app/src/main/assets/index.html','utf8');
const debug=fs.readFileSync(root+'/.build/app/app/src/debug/assets/index.html','utf8');

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v4.0.13 -->'),'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='4.0.13';"),'GAME_VERSION');
ok(H.includes("t('版本号 v4.0.13',GAME_VERSION==='4.0.13');"),'自检版本断言');
ok(H.includes('>v4.0.13</span>'),'调试台标题版本');
ok(/versionCode\s+84/.test(gradle),'Gradle versionCode 84');
ok(/versionName\s+"4\.0\.13"/.test(gradle),'Gradle versionName 4.0.13');
ok(bridge.includes('return "4.0.13";'),'MainActivity 版本');
ok(mcp.includes("version: '4.0.13'"),'MCP 版本');
ok(release.includes("const GAME_VERSION='4.0.13';"),'正式资源已同步');
ok(debug.includes("const GAME_VERSION='4.0.13';"),'调试资源已同步');
ok(release.includes('v4.0.13 排位战模式'),'正式资源含排位战模块');
ok(!/dbgModal/.test(release),'正式资源已剔除调试台');

/* ---------------- 2. 取出模块并运行 ---------------- */
const modStart=H.indexOf('/* ==========================================================================\n   v4.0.13 排位战模式');
const modEnd=H.indexOf('window.Ranked=Ranked;');
ok(modStart>0,'定位排位战模块开头');
ok(modEnd>modStart,'定位排位战模块结尾');
const modSrc=H.slice(modStart,modEnd)+'\nwindow.Ranked=Ranked;';
const sandbox={console,Math,JSON,Number,Array,Object,String,Date,parseInt,parseFloat,isFinite,
  window:{},setTimeout:()=>0,clearTimeout:()=>0,setInterval:()=>0,clearInterval:()=>0};
sandbox.RANK_ICON_JPEG=['d0','d1','d2','d3','d4','d5','d6'];
sandbox.RANK_ICON_BRAIN='brain';
vm.createContext(sandbox);
vm.runInContext(modSrc,sandbox);
const R=sandbox.window.Ranked;
ok(!!R,'模块可独立加载并导出 Ranked');
const D=R&&R.__dev;

/* ---------------- 3. 段位表 ---------------- */
const TIERS=['快乐儿童','嬉皮少年','忙碌初中','森严高中','开放大学','苦逼研究生','龙神院士','最强大脑'];
const SUB_CUPS=[0,100,200,300,400,600,800,1000,1200,1400,1600,1900,2200,2500,2800,3100,
                3400,3800,4200,4600,5000,5500,6000,6500,7000,7500,8000,8600,9300,10000];
ok(H.includes("'快乐儿童'")&&H.includes("'最强大脑'"),'8 大段位名称存在');
TIERS.forEach((n,i)=>{
  ok(H.includes("name:'"+n+"'"),'段位名 '+n);
});
const subNames=['学前班','小班','中班','大班','一年级','二年级','三年级','四年级','五年级','六年级',
  '初一','初二','初三','高一','高二','高三','大一','大二','大三','大四','硕士','博士','博士后',
  '院士','副院长','院长','半决赛','季军','亚军','冠军'];
ok(subNames.length===30,'小段位共 30 个');
subNames.forEach(n=>{ ok(H.includes("'"+n+"'"),'小段位 '+n); });

/* 奖杯临界点：逐个定位 */
SUB_CUPS.forEach((c,i)=>{
  const p=R.posOf(c);
  ok(p.idx===i,'奖杯 '+c+' 定位到第 '+i+' 小段（实得 '+p.idx+'）');
});
ok(R.posOf(99).idx===0,'99 杯仍是学前班');
ok(R.posOf(100).idx===1,'100 杯升小班');
ok(R.posOf(3399).t===3,'3399 仍是森严高中');
ok(R.posOf(3400).t===4,'3400 进开放大学');
ok(R.posOf(7500).t===6,'7500 进龙神院士');
ok(R.posOf(8000).t===7,'8000 进最强大脑');
ok(R.posOf(10000).idx===29,'10000 杯到冠军');
ok(R.posOf(10001).idx===29,'超过 10000 仍为冠军');
ok(R.posOf(7999).t===6,'7999 尚未进传奇');
ok(R.posOf(0).next===100,'学前班下一临界点 100');

/* ---------------- 4. 对手速率 k ---------------- */
const kCases=[[0,0.06],[1000,0.06],[5000,0.06],[5500,0.06],
  [6000,0.062],[6500,0.064],[7000,0.066],[7500,0.068],[8000,0.07],
  [8200,0.072],[8400,0.074],[9000,0.08],[9300,0.082],[9999,0.088],
  [10000,0.09],[10200,0.0918],[10400,0.09364],[12000,0.10971],[20000,0.24224]];
kCases.forEach(([c,k])=>{
  ok(Math.abs(R.kOf(c)-k)<1e-5,'k(' +c+') 应为 '+k+'，实得 '+R.kOf(c));
});

/* v4.0.8 段位分组：幼儿园三段拆开 */
ok(D.groupOf(R.posOf(0))===0,'学前班 → 10 以内');
ok(D.groupOf(R.posOf(100))===1&&D.groupOf(R.posOf(200))===1,'小班 / 中班 → 20 以内');
ok(D.groupOf(R.posOf(300))===2,'大班 → 40 以内');
ok(D.groupOf(R.posOf(400))===3&&D.groupOf(R.posOf(800))===3,'一~三年级 → 同一组');
ok(D.groupOf(R.posOf(1000))===4&&D.groupOf(R.posOf(1200))===4,'四~五年级 → 同一组');
ok(D.groupOf(R.posOf(1400))===5,'六年级单独成组');
ok(D.groupOf(R.posOf(1600))===6&&D.groupOf(R.posOf(1900))===7&&D.groupOf(R.posOf(2200))===8,'初一到初三分组');
ok(D.groupOf(R.posOf(2500))===9&&D.groupOf(R.posOf(2800))===9,'高一高二 → 高中组');
ok(D.groupOf(R.posOf(3400))===10,'大学单独成组');
ok(D.groupOf(R.posOf(5000))===11&&D.groupOf(R.posOf(6500))===11&&D.groupOf(R.posOf(8000))===11,'研究生及以上同组');
ok(modSrc.includes('博士及以下统一 0.06'),'v4.0.8 k 规则已写入模块');
ok(modSrc.includes('AudioSys.sampleSfx(6,0.17)'),'快出局报警声减弱一半（0.17）');
ok(!modSrc.includes('AudioSys.sampleSfx(6,0.34)'),'旧报警声 0.34 已移除');

/* ---------------- 5. 各段题目范围 ---------------- */
function numsOf(s){ return (s.match(/\d+/g)||[]).map(Number); }
function bandTest(cups,times,fn,label){
  let bad=0,detail='';
  for(let i=0;i<times;i++){
    const q=R.genQuestion(cups);
    const r=fn(q);
    if(r!==true&&bad<3){ detail=String(r)+' ← '+q.html.replace(/<[^>]+>/g,''); bad++; }
  }
  ok(bad===0,label+(detail?(' 例：'+detail):''));
}
/* 学前班：10 以内加减 */
bandTest(0,120,q=>{
  if(q.kind!=='num') return 'kind='+q.kind;
  const m=q.html.replace(/<[^>]+>/g,'').match(/^(\d+) ([+−]) (\d+)$/);
  if(!m) return '格式';
  const a=+m[1],b=+m[3],v=m[2]==='+'?a+b:a-b;
  if(a>10||b>10) return '操作数超过10';
  if(v<0||v>10) return '结果超出10';
  if(+q.ans[0]!==v) return '答案错';
  return true;
},'学前班：10 以内加减且答案正确');
/* v4.0.8 小班 / 中班：20 以内；大班：40 以内 */
function kidTest(cups,lim,label){
  bandTest(cups,150,q=>{
    if(q.kind!=='num') return 'kind='+q.kind;
    const m=q.html.replace(/<[^>]+>/g,'').match(/^(\d+) ([+−]) (\d+)$/);
    if(!m) return '格式';
    const a=+m[1],b=+m[3],v=m[2]==='+'?a+b:a-b;
    if(a>lim||b>lim||v>lim||v<0) return '超出'+lim;
    return +q.ans[0]===v||'答案错';
  },label);
}
kidTest(100,20,'小班：20 以内加减');
kidTest(200,20,'中班：20 以内加减');
kidTest(300,40,'大班：40 以内加减');
/* 1-3 年级：两到三位数加减 / 一位×一位、一位×两位；v4.0.8 起无比大小 */
bandTest(400,300,q=>{
  if(q.kind!=='num') return 'kind='+q.kind;
  const t=q.html.replace(/<[^>]+>/g,'').trim();
  if(/\?/.test(t)) return '出现比大小';
  if(t.includes('×')){
    const n=numsOf(t);
    if(n.some(x=>x>99)) return '乘法因数过大';
    if(n[0]>9&&n[1]>9) return '出现两位×两位';
    if(n[0]%10===0||n[1]%10===0) return '乘法因数带 0 结尾';
    return +q.ans[0]===n[0]*n[1]||'乘法答案错';
  }
  const m=t.match(/^(\d+) ([+−]) (\d+)$/);
  if(!m) return '加减格式';
  const a=+m[1],b=+m[3];
  if(a<11&&b<11) return '一位数加减不该出现';
  return +q.ans[0]===(m[2]==='+'?a+b:a-b)||'加减答案错';
},'1-3 年级题型与答案（无比大小）');
/* 4-6 年级：不含两位数加减；含 30 以内两位×两位、一元一次 */
let sawE1=false,saw22=false;
bandTest(1000,200,q=>{
  if(q.kind==='num'){
    const t=q.html.replace(/<[^>]+>/g,'');
    if(t.includes('x')){ sawE1=true; return true; }
    if(t.includes('×')){
      const n=numsOf(t);
      if(n[0]>9&&n[1]>9){ saw22=true; if(n[0]>30||n[1]>30) return '两位×两位超过30'; }
      return +q.ans[0]===n[0]*n[1]||'乘法答案错';
    }
    const m=t.match(/^(\d+) ([+−]) (\d+)$/);
    if(!m) return '格式';
    if(+m[1]<100&&+m[3]<100) return '出现两位数加减';
    return true;
  }
  return true;
},'4-6 年级：排除两位数加减、包含 30 以内两位×两位');
ok(sawE1,'4-6 年级出现一元一次方程');
ok(saw22,'4-6 年级出现 30 以内两位×两位');
/* 初一：只有乘法（一位×两位、两位×两位）与简单二元一次，无比大小 */
bandTest(1600,400,q=>{
  if(q.kind==='num'){
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    if(/[+−]/.test(t)) return '出现加减法';
    if(t.includes('x')) return '出现方程';
    if(/^\d × \d$/.test(t)) return '出现一位数×一位数';
    const m=t.match(/^(\d+) × (\d+)$/);
    if(!m) return '格式';
    if(m[1].length>2||m[2].length>2) return '超出两位数范围';
    if(+m[1]%10===0||+m[2]%10===0) return '乘法因数带 0 结尾';
    return +q.ans[0]===+m[1]*+m[2]||'乘法答案错';
  }
  if(q.kind==='sys') return true;
  return 'kind='+q.kind;
},'初一：乘法与简单二元一次，无比大小');
/* 初二 / 初三：只有乘法、一元二次、二元一次，无比大小 */
[[1900,'初二'],[2200,'初三']].forEach(([c,label])=>{
  bandTest(c,400,q=>{
    if(q.kind==='cmp'||/\?/.test(q.html.replace(/<[^>]+>/g,''))) return '出现比大小';
    if(q.kind==='num'){
      const m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/);
      if(!m) return '格式';
      const a=+m[1],b=+m[2];
      if(a%10===0||b%10===0) return '乘法因数带 0 结尾';
      if(label==='初三'&&Math.min(a,b)<30&&Math.max(a,b)<30) return '出现两因数都<30';
      return +q.ans[0]===a*b||'乘法答案错';
    }
    return (q.kind==='eq'||q.kind==='sys')||('kind='+q.kind);
  },label+'：乘法 / 一元二次 / 二元一次，无比大小');
});
/* 高中：三位×三位（≤199）/ 两位×两位（至少一因数≥50）/ 一元二次 / 二元一次；无比大小 */
let saw33=false;
bandTest(2500,500,q=>{
  if(q.kind==='cmp') return '出现比大小';
  if(q.kind==='num'){
    const m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/);
    if(!m) return '格式';
    const a=+m[1],b=+m[2];
    if(a%10===0||b%10===0) return '乘法因数带 0 结尾';
    if(a>99&&b>99){ saw33=true; if(a>199||b>199) return '三位×三位因数超过199'; }
    if(Math.min(a,b)<50&&Math.max(a,b)<50) return '出现两因数都<50的乘法';
    return +q.ans[0]===a*b||'乘法答案错';
  }
  return (q.kind==='eq'||q.kind==='sys')||('kind='+q.kind);
},'高中：乘法与方程，无比大小');
ok(saw33,'高中出现三位数×三位数');
/* 大学：只有三位×三位（≤499）/ 一元二次 / 三元一次；无比大小 */
let sawUniMul=0;
bandTest(3400,400,q=>{
  if(q.kind==='cmp') return '出现比大小';
  if(q.kind==='num'){
    const m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/);
    if(!m) return '格式';
    const a=+m[1],b=+m[2];
    if(a<100||b<100) return '出现非三位×三位';
    if(a>499||b>499) return '三位×三位因数超过499';
    if(a%10===0||b%10===0) return '乘法因数带 0 结尾';
    sawUniMul++;
    return +q.ans[0]===a*b||'乘法答案错';
  }
  return (q.kind==='eq'||q.kind==='sys')||('kind='+q.kind);
},'大学：三位×三位与方程，无比大小');
ok(sawUniMul>60,'大学乘法样本足够（'+sawUniMul+' 道）');

/* v4.0.8 /* v4.0.8：排位战彻底没有比大小 */
(function(){
  let cmp=0,ex='';
  for(let c=0;c<=10000;c+=25){
    for(let i=0;i<40;i++){
      const q=R.genQuestion(c);
      if(q.kind==='cmp'||/\?/.test(q.html)){ cmp++; if(!ex) ex=c+' 杯 '+q.html; }
    }
  }
  ok(cmp===0,'排位战全段位不再出现比大小'+(ex?('（'+ex+'）'):''));
})();
ok(!modSrc.includes('qCmp')&&!modSrc.includes("kind:'cmp'"),'模块内比大小实现已删除');
ok((D.types[6]||[]).join(',')==='mul12,mul22,sys1x','初一题型表：mul12/mul22/sys1x');
ok((D.types[7]||[]).join(',')==='mul22,eq2s,sys2s','初二题型表：mul22/eq2s/sys2s');
ok((D.types[8]||[]).join(',')==='mul22w,eq2m,sys2m','初三题型表：mul22w/eq2m/sys2m');
ok((D.types[9]||[]).join(',')==='mul22w50,mul33h,eq2m,sys2m','高中题型表：mul22w50/mul33h/eq2m/sys2m');
ok((D.types[10]||[]).join(',')==='mul33u,eq3,sys3','大学题型表：mul33u/eq3/sys3（v4.0.13 删一元二次）');
ok((D.types[11]||[]).join(',')==='mul33u,eq3,sys3','研究生及以上题型表：mul33u/eq3/sys3');
ok((D.weights[10]||[]).join(',')==='1,1,1'&&(D.weights[11]||[]).join(',')==='1,1,1','大学及以上三类题型权重 1:1:1');
[0,1,2,3,4,5,6,7,8,9,10,11].forEach(g=>{
  ok(!(D.types[g]||[]).some(t=>/^cmp/.test(t)),'第 '+g+' 组题型不含比大小');
});

/* v4.0.8：每题得分 1600 − (用时+4×错次)×40，下限 800 */
ok(typeof D.qGain==='function','暴露 qGain 供校验');
ok(D.qGain(0,0)===1600,'0 秒 0 错 → 1600');
ok(D.qGain(1,0)===1560,'1 秒 → 1560');
ok(D.qGain(10,0)===1200,'10 秒 → 1200');
ok(D.qGain(20,0)===800,'20 秒 → 800');
ok(D.qGain(180,0)===800,'3 分钟也保底 800');
ok(D.qGain(10,1)===1040,'错一次 = 多 4 秒 → 1040');
ok(D.qGain(0,5)===800,'错 5 次直接触底');
ok(D.qGain(5,0)>D.qGain(5,1),'同用时错得越少分越高');

/* v4.0.8：乘法两端都不以 0 结尾 */
(function(){
  let n=0,bad=0,ex='';
  for(let c=0;c<=10000;c+=50){
    for(let i=0;i<30;i++){
      const q=R.genQuestion(c);
      if(q.kind!=='num') continue;
      const m=q.html.replace(/<[^>]+>/g,'').trim().match(/^(\d+) × (\d+)$/);
      if(!m) continue;
      n++;
      if(+m[1]%10===0||+m[2]%10===0){ bad++; if(!ex) ex=c+' 杯 '+m[0]; }
    }
  }
  ok(n>500,'乘法样本足够（'+n+' 道）');
  ok(bad===0,'乘法两端均不以 0 结尾'+(ex?('（'+ex+'）'):''));
})();
ok(D.riNZ(11,30)%10!==0&&D.riNZ(100,110)%10!==0,'riNZ 不返回 0 结尾数');

/* v4.0.8：简单题权重降低 */
ok(JSON.stringify(D.weights[6])==='[1,3,3]'&&JSON.stringify(D.weights[9])==='[1,3,2,3]','权重表已写入（初一 / 高中）');
(function(){
  let simple=0,total=0;
  for(let i=0;i<4000;i++){
    const q=R.genQuestion(1600);
    total++;
    if(q.kind==='num'&&/^\d × \d{2}$/.test(q.html.replace(/<[^>]+>/g,'').trim())) simple++;
  }
  const rate=simple/total;
  ok(rate<0.20,'初一一位数×两位数占比 '+(rate*100).toFixed(1)+'%（权重 1/7）');
})();

/* 一元二次 / 方程组答案正确性 */
bandTest(1900,80,q=>{
  if(q.kind==='eq'){
    const t=q.html.replace(/<sup>2<\/sup>/,'²');
    const m=t.match(/^(\d*)x²(?: ([+−]) (\d*)x)?(?: ([+−]) (\d+))? = 0$/);
    if(!m) return '二次方程格式';
    const a=m[1]===''?1:+m[1];
    const b=m[2]?(m[2]==='−'?-1:1)*(m[3]===''?1:+m[3]):0;
    const c=m[4]?(m[4]==='−'?-1:1)*(+m[5]):0;
    const roots=q.ans.map(Number);
    if(roots[0]===roots[1]) return '根重复';
    return roots.every(r=>a*r*r+b*r+c===0)||'根不满足方程';
  }
  if(q.kind==='sys'){
    const sol=q.ans.map(Number);
    const lines=(q.html.match(/class="sys-line">([^<]+)</g)||[]).map(s=>s.replace(/class="sys-line">/,'').replace(/<$/,''));
    if(!lines.length) return '方程组格式';
    for(const line of lines){
      const m=line.match(/^([^=]+) = (-?\d+)$/);
      if(!m) return '方程行格式';
      let s=m[1].replace(/−/g,'-').replace(/\s/g,'');
      let v=0,rest=s,i=0;
      const vars=['x','y','z'];
      // 逐项解析：±系数+变量
      const terms=s.replace(/-/g,'+-').split('+').filter(x=>x!=='');
      for(const t of terms){
        const mm=t.match(/^(-?)(\d*)([xyz])$/);
        if(!mm) return '项格式';
        const coef=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
        const vi=vars.indexOf(mm[3]);
        if(vi<0||vi>=sol.length) return '未知数越界';
        v+=coef*sol[vi];
      }
      if(v!==+m[2]) return '答案不满足该方程';
    }
    return true;
  }
  return true;
},'一元二次与方程组答案正确性');

/* v4.0.8：初一及以上删掉「一位数 × 一位数」 */
function isMul11(q){
  if(q.kind!=='num') return false;
  return /^\d × \d$/.test(q.html.replace(/<[^>]+>/g,'').trim());
}
[[1600,'初一'],[1900,'初二'],[2200,'初三'],[2500,'高一'],[3100,'高三'],[3400,'大学'],[6500,'研究院'],[8000,'最强大脑']]
  .forEach(([c,label])=>{
    let mul=0,ex='';
    for(let i=0;i<2500;i++){
      const q=R.genQuestion(c);
      if(isMul11(q)){ mul++; if(!ex) ex=q.html; }
    }
    ok(mul===0,label+'：不再出现一位数 × 一位数'+(ex?('（'+ex+'）'):''));
  });
ok((D.types[4]||[]).includes('mul11'),'四~五年级仍保留一位数×一位数');
[[5,'六年级'],[6,'初一'],[7,'初二'],[8,'初三'],[9,'高中'],[10,'大学'],[11,'研究生及以上']].forEach(([g,label])=>{
  ok(!(D.types[g]||[]).includes('mul11'),label+'题型表不含 mul11');
});
ok((D.types[6]||[]).includes('sys1x'),'初一题型表加入简单二元一次 sys1x');

/* v4.0.8：初一方程组——其中一式只含 x，可直接解出 x；两式代入答案成立 */
let sys1n=0;
bandTest(1700,90,q=>{
  if(q.kind!=='sys') return true;
  sys1n++;
  const lines=(q.html.match(/class="sys-line">([\s\S]*?)<\/span>/g)||[])
    .map(s=>s.replace(/class="sys-line">/,'').replace(/<\/span>$/,'').trim());
  if(lines.length!==2) return '方程组应为两行，实得 '+lines.length;
  if(/y/.test(lines[0])||!/x/.test(lines[0])) return '第一式必须只含 x（实为 '+lines[0]+'）';
  if(!/y/.test(lines[1])) return '第二式应含 x、y';
  const sol=q.ans.map(Number);
  if(sol.length!==2) return '应有 x、y 两个答案';
  for(const line of lines){
    const m=line.match(/^([^=]+) = (-?\d+)$/);
    if(!m) return '方程行格式';
    const s=m[1].replace(/−/g,'-').replace(/\s/g,'');
    let v=0;
    for(const t of s.replace(/-/g,'+-').split('+').filter(x=>x!=='')){
      const mm=t.match(/^(-?)(\d*)([xyz])?$/);
      if(!mm) return '项格式';
      const coef=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
      if(mm[3]){ const vi='xyz'.indexOf(mm[3]); v+=coef*sol[vi]; } else v+=coef;
    }
    if(v!==+m[2]) return '答案不满足该方程（'+line+'）';
  }
  // 第一式单独可解：x 系数存在且答案确实满足它
  return true;
},'初一简单二元一次方程组');
ok(sys1n>20,'初一方程组样本量足够（'+sys1n+' 道）');
ok(typeof D.qSys1x==='function','暴露 qSys1x 供校验');

/* v4.0.8：三位×三位因数上限——高中 <200，大学及以上 <500 */
function mul33Test(cups,hi,label){
  let n=0,bad=0,badAns=0,ex='',lo=9999,mx=0;
  for(let i=0;i<6000;i++){
    const q=R.genQuestion(cups);
    if(q.kind!=='num') continue;
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    const m=t.match(/^(\d+) × (\d+)$/);
    if(!m) continue;
    const a=+m[1],b=+m[2];
    if(a<100||b<100) continue;
    n++;
    lo=Math.min(lo,a,b); mx=Math.max(mx,a,b);
    if(a>hi||b>hi){ bad++; if(!ex) ex=t; }
    if(a*b!==+q.ans[0]){ badAns++; if(!ex) ex='答案错 '+t; }
  }
  ok(n>300,label+'：三位×三位样本足够（'+n+' 道）');
  ok(bad===0,label+'：两因数均不超过 '+hi+'（实际 '+lo+'~'+mx+'）');
  ok(badAns===0,label+'：乘积答案正确');
}
mul33Test(2500,199,'高一');
mul33Test(2800,199,'高二');
mul33Test(3100,199,'高三');
mul33Test(3400,499,'大学');
mul33Test(6000,499,'研究院');
mul33Test(8000,499,'最强大脑');
ok(modSrc.includes('qMul33(199)')&&modSrc.includes('qMul33(499)'),'高中 / 大学及以上分别使用 199 / 499 上限');
ok((D.types[9]||[]).includes('mul33h')&&(D.types[10]||[]).includes('mul33u')&&(D.types[11]||[]).includes('mul33u'),'题型表 高中 mul33h、大学及以上 mul33u');
ok(!(D.types[10]||[]).includes('mul22w50')&&!(D.types[11]||[]).includes('mul22w50'),'大学及以上不出两位数乘法');


/* v4.0.8：六年级删掉一位数×一位数 */
bandTest(1400,1200,q=>{
  if(q.kind==='num'){
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    const m=t.match(/^(\d+) × (\d+)$/);
    if(m&&+m[1]<10&&+m[2]<10) return '六年级出现一位数×一位数';
  }
  return true;
},'六年级：无一位数×一位数');

/* v4.0.8：初三不出两因数都 <30 的乘法 */
bandTest(2200,1500,q=>{
  if(q.kind==='num'&&q.html.includes('×')){
    const n=numsOf(q.html);
    if(n.length>=2&&Math.min(n[0],n[1])<30&&Math.max(n[0],n[1])<30) return '初三出现两因数都<30';
  }
  return true;
},'初三：无两因数都<30 的乘法');

/* v4.0.13：大学及以上只有三位×三位（<500）/ 一元三次（ax³+bx²+cx+d=0，三根）/ 三元一次，各 1/3 */
function parsePoly3(t){
  // 返回 {a,b,c,d} 或 null
  const s=t.replace(/²/g,'^2').replace(/³/g,'^3').replace(/−/g,'-').replace(/\s/g,'');
  if(!/x\^3/.test(s)) return null;
  const body=s.replace(/=0$/,'');
  const coef={a:0,b:0,c:0,d:0};
  const terms=body.replace(/-/g,'+-').split('+').filter(x=>x!=='');
  for(const term of terms){
    let mm;
    if((mm=term.match(/^(-?)(\d*)x\^3$/))) coef.a=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
    else if((mm=term.match(/^(-?)(\d*)x\^2$/))) coef.b=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
    else if((mm=term.match(/^(-?)(\d*)x$/))) coef.c=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
    else if((mm=term.match(/^(-?)(\d+)$/))) coef.d=(mm[1]==='-'?-1:1)*(+mm[2]);
    else return null;
  }
  return coef;
}
[[3400,'大学'],[5000,'研究生'],[6500,'院士'],[8000,'最强大脑']].forEach(([c,label])=>{
  let eq3=0,sys3=0,mulN=0,ex='',cntBad='',rootBad='',coefBad='';
  for(let i=0;i<3000;i++){
    const q=R.genQuestion(c);
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    if(q.kind==='cmp'){ if(!ex) ex='仍出现比大小 '+t; continue; }
    if(q.kind==='eq'){
      eq3++;
      if(q.ans.length!==3&&!cntBad) cntBad='答案框数量 '+q.ans.length+'（'+t+'）';
      if((q.labels||[]).length!==3&&!cntBad) cntBad='标签数量 '+JSON.stringify(q.labels);
      const p=parsePoly3(t);
      if(!p){ if(!ex) ex='三次格式 '+t; continue; }
      if(p.a===0&&!coefBad) coefBad='三次项系数为 0：'+t;
      // 三个根都要满足方程，且互不相同、非 0、±7 内
      const rs=q.ans.map(Number);
      if(new Set(rs).size!==3&&!rootBad) rootBad='出现重根 '+q.ans.join(',')+'（'+t+'）';
      for(const r of rs){
        if(r===0&&!rootBad) rootBad='出现 x=0 的根（'+t+'）';
        if(Math.abs(r)>7&&!rootBad) rootBad='根越界 '+r+'（'+t+'）';
        const v=((p.a*r+p.b)*r+p.c)*r+p.d;
        if(v!==0&&!rootBad) rootBad='根不满足方程 r='+r+'（'+t+'）';
      }
      continue;
    }
    if(q.kind==='sys'){
      if(q.ans.length!==3&&!ex) ex='出现非三元一次（'+q.ans.length+' 元）';
      if(q.ans.length===3) sys3++;
      continue;
    }
    if(/×/.test(t)){
      mulN++;
      const n=numsOf(t);
      if(n[0]<100||n[1]<100||n[0]>499||n[1]>499){ if(!ex) ex='乘法越界 '+t; }
      if(n[0]%10===0||n[1]%10===0){ if(!ex) ex='乘法带 0 结尾 '+t; }
    }else if(!ex) ex='出现其他题型 '+t;
  }
  ok(!ex,label+'：题型仅三位×三位 / 一元三次 / 三元一次'+(ex?('（'+ex+'）'):''));
  ok(!cntBad,label+'：三次方程恰好 3 个答案框'+(cntBad?('（'+cntBad+'）'):''));
  ok(!rootBad,label+'：三次方程三根互异、非 0、±7 内且满足方程'+(rootBad?('（'+rootBad+'）'):''));
  ok(!coefBad,label+'：三次方程 ax³ 项系数不为 0'+(coefBad?('（'+coefBad+'）'):''));
  const tot=eq3+sys3+mulN;
  ok(eq3>0&&sys3>0&&mulN>0,label+'：三类题型均出现（三次 '+eq3+' / 三元 '+sys3+' / 乘法 '+mulN+'）');
  // 1:1:1
  const tol=tot*0.06;
  ok(Math.abs(eq3-tot/3)<tol&&Math.abs(sys3-tot/3)<tol&&Math.abs(mulN-tot/3)<tol,
     label+'：三类概率 1:1:1（'+eq3+'/'+sys3+'/'+mulN+'，总 '+tot+'）');
});
ok((D.types[11]||[]).join(',')==='mul33u,eq3,sys3','研究生及以上题型表为 mul33u/eq3/sys3');
ok(typeof D.qEq3==='function','暴露 qEq3 供校验');
ok(!modSrc.includes('qCmp(25000,150000')&&!modSrc.includes('qCmp(50000,500000'),'高位比大小区间代码已移除');

/* ---------------- 5.5 v4.0.13：三元一次降难 ---------------- */
function parseSysLines(q){
  return (q.html.match(/class="sys-line">([\s\S]*?)<\/span>/g)||[])
    .map(s=>s.replace(/class="sys-line">/,'').replace(/<\/span>$/,'').trim());
}
function sysLineHolds(line,sol){
  const m=line.match(/^([^=]+) = (-?\d+)$/);
  if(!m) return null;
  const s=m[1].replace(/−/g,'-').replace(/\s/g,'');
  const vars=['x','y','z'];
  let v=0;
  for(const t of s.replace(/-/g,'+-').split('+').filter(x=>x!=='')){
    const mm=t.match(/^(-?)(\d*)([xyz])$/);
    if(!mm) return null;
    const coef=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
    const vi=vars.indexOf(mm[3]);
    if(vi<0||vi>=sol.length) return null;
    v+=coef*sol[vi];
  }
  return v===+m[2];
}
[[3400,'大一'],[4200,'大三'],[5000,'硕士'],[6500,'院士'],[8000,'最强大脑']].forEach(([c,label])=>{
  let tri=0,allOne=0,ex='',ansEx='',oneEx='',posEx='';
  for(let i=0;i<4000;i++){
    const q=R.genQuestion(c);
    if(q.kind!=='sys'||q.ans.length!==3) continue;
    tri++;
    if(q.n!==3&&!ex) ex=label+'：三元一次缺 n=3 标记';
    const sol=q.ans.map(Number);
    // v4.0.13：答案范围 0~5
    if(sol.some(v=>v<0||v>5)&&!ansEx) ansEx=label+'：答案越界 '+q.ans.join(',')+'（'+q.html.replace(/<[^>]+>/g,' ')+'）';
    const lines=parseSysLines(q);
    if(lines.length!==3&&!ex) ex=label+'：三元一次应为三行，实得 '+lines.length;
    for(const l of lines){
      const r=sysLineHolds(l,sol);
      if(r===null&&!ex) ex=label+'：方程行无法解析 '+l;
      if(r===false&&!ex) ex=label+'：答案不满足方程 '+l+'（'+q.ans.join(',')+'）';
      // 12 个项（3 行 × x/y/z/常数）必须全为正：行内不出现任何负号
      if(/[−-]/.test(l)&&!posEx) posEx=label+'：出现非正项 '+l;
    }
    const one=lines.some(l=>/^x \+ y \+ z = -?\d+$/.test(l));
    if(one) allOne++;
    // v4.0.13：全段位都必须有一式三项系数「直接为 1」，不能是 2x+2y+2z 之类约分出来的
    if(!one&&!oneEx){
      const scaled=lines.some(l=>/^(\d)x \+ \1y \+ \1z = /.test(l));
      oneEx=label+'：缺少系数全 1 的一式'+(scaled?'（出现靠约分的同系数式：'+lines.join(' / ')+'）':'（'+lines.join(' / ')+'）');
    }
  }
  ok(tri>60,label+'：三元一次样本充足（'+tri+' 题）');
  ok(!ex,label+'：三元一次结构/答案自洽'+(ex?('（'+ex+'）'):''));
  ok(!ansEx,label+'：所有答案在 0~5 之内'+(ansEx?('（'+ansEx+'）'):''));
  ok(!posEx,label+'：12 个项系数全为正'+(posEx?('（'+posEx+'）'):''));
  ok(!oneEx,label+'：必有一式 x + y + z = c'+(oneEx?('（'+oneEx+'）'):''));
  ok(allOne===tri,label+'：三元一次 100% 全 1 式（'+allOne+'/'+tri+'）');
});
ok(typeof D.qSys==='function','暴露 qSys 供校验');
(function(){
  const q=D.qSys(3,6,{oneAll:true});
  ok(q.kind==='sys'&&q.n===3&&q.ans.length===3,'qSys(3,6,oneAll) 返回三元一次');
  const lines=parseSysLines(q);
  ok(lines.some(l=>/^x \+ y \+ z = -?\d+$/.test(l)),'qSys oneAll：第一式系数全 1');
  ok(q.ans.every(v=>Math.abs(+v)<=6),'qSys(3,6)：答案不超 ±6');
  const q2=D.qSys(3,6);
  ok(q2.ans.every(v=>Math.abs(+v)<=6),'qSys 默认 rh=6 时答案不超 ±6');
  // v4.0.13：posAll 全正 + 0~5
  let pBad='';
  for(let i=0;i<800;i++){
    const q3=D.qSys(3,5,{xOne:true,posAll:true});
    if(q3.ans.some(v=>+v<0||+v>5)&&!pBad) pBad='答案越界 '+q3.ans.join(',');
    for(const l of parseSysLines(q3)) if(/[−-]/.test(l)&&!pBad) pBad='负项 '+l;
    if(parseSysLines(q3).length!==3&&!pBad) pBad='行数 '+parseSysLines(q3).length;
  }
  ok(!pBad,'qSys(posAll)：答案 0~5 且 12 项全正'+(pBad?('（'+pBad+'）'):''));
  // v4.0.13：二元 x 项系数必为正
  let xBad='';
  for(let i=0;i<800;i++){
    const q4=D.qSys(2,15,{xPos:true});
    for(const l of parseSysLines(q4)){
      const head=l.replace(/^[−-]/,'').match(/^(\d*)x/);
      if(!head&&!xBad) xBad='缺少 x 项 '+l;
      else if(head&&/^[−-]/.test(l)&&!xBad) xBad='x 项为负 '+l;
      else if(head&&head[1]!==''&&+head[1]<=0&&!xBad) xBad='x 系数非正 '+l;
    }
  }
  ok(!xBad,'qSys(xPos)：二元一次 x 项系数必为正'+(xBad?('（'+xBad+'）'):''));
})();
/* 减速只在「三元一次且未解出且对局中」生效 */
(function(){
  const S=D.state;
  const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false; S.q={kind:'sys',n:3};
  const a=D.triSlow();
  S.locked=true; const b=D.triSlow();
  S.locked=false; S.q={kind:'sys',n:2}; const c=D.triSlow();
  S.q={kind:'num'}; const d=D.triSlow();
  S.active=false; S.q={kind:'sys',n:3}; const e=D.triSlow();
  S.q=save.q; S.locked=save.locked; S.active=save.active;
  ok(a===true,'三元一次未解出 → 触发减速');
  ok(b===false,'已解出（locked）→ 不减速');
  ok(c===false,'二元一次 → 不减速');
  ok(d===false,'普通算式 → 不减速');
  ok(e===false,'不在对局中 → 不减速');
})();
ok(D.TRI_SLOW===0.6,'三元一次减速比例 60%');
ok(Math.abs(D.slowFactor()-1)<1e-9,'无减速题时推进倍率 1');
/* 三元题下推进倍率 0.4 */
(function(){
  const S=D.state; const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false; S.q={kind:'sys',n:3};
  ok(Math.abs(D.slowFactor()-0.4)<1e-9,'三元一次推进倍率 0.4（放缓 60%）');
  S.q=save.q; S.locked=save.locked; S.active=save.active;
})();
/* v4.0.13：一元三次减速 15% */
ok(D.EQ3_SLOW===0.15,'一元三次减速比例 15%');
(function(){
  const S=D.state; const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false; S.q={kind:'num',cubic:true};
  ok(D.eq3Slow()===true,'一元三次未解出 → 触发减速');
  ok(Math.abs(D.slowFactor()-0.85)<1e-9,'一元三次推进倍率 0.85（放缓 15%）');
  S.locked=true;
  ok(D.eq3Slow()===false,'一元三次已解出 → 不减速');
  S.locked=false; S.q={kind:'num'};
  ok(D.eq3Slow()===false,'普通算式无 cubic 标记 → 不减速');
  S.q={kind:'sys',n:2,cubic:true};
  ok(D.eq3Slow()===true&&Math.abs(D.slowFactor()-0.85)<1e-9,'带 cubic 标记一律按三次减速');
  S.q=save.q; S.locked=save.locked; S.active=save.active;
})();
/* 真一元三次题必须带 cubic 标记（否则对局里不减速） */
(function(){
  let n=0,noFlag=0;
  for(let i=0;i<200;i++){
    const q=D.qEq3();
    n++;
    if(q.cubic!==true) noFlag++;
  }
  ok(n===200&&noFlag===0,'qEq3 全部带 cubic 标记');
})();

/* ---------------- 5.6 v4.0.13：低段位方程收紧 + 大学三次方程 ---------------- */
ok(Array.isArray(D.ROOT_CAP)&&D.ROOT_CAP.join(',')==='30,15,3','解上限表 30/15/3');
ok(D.EQ_COEF_CAP===500,'一元二次系数上限 500');
/* 低段位（初二/初三/高中）一元二次：答案 ≤15，各项系数 ≤500 */
[[1900,'初二'],[2200,'初三'],[2500,'高中']].forEach(([c,label])=>{
  let eqn=0,ex='',maxHi=0,coefMax=0;
  for(let i=0;i<3000;i++){
    const q=R.genQuestion(c);
    if(q.kind!=='eq') continue;
    eqn++;
    const a=q.ans.map(Number).sort((x,y)=>y-x);
    maxHi=Math.max(maxHi,a[0]);
    if(a[0]>15&&!ex) ex=label+'：最大解 '+a[0]+' 超过 15（'+q.html+'）';
    if(a[1]>15&&!ex) ex=label+'：第二解 '+a[1]+' 超过 15（'+q.html+'）';
    if(a[0]===a[1]&&!ex) ex=label+'：重根（'+q.html+'）';
    const t=q.html.replace(/<sup>2<\/sup>/,'²');
    const m=t.match(/^(\d*)x²(?: ([+−]) (\d*)x)?(?: ([+−]) (\d+))? = 0$/);
    if(!m&&!ex){ ex=label+'：二次方程格式 '+t; continue; }
    const aa=m[1]===''?1:+m[1];
    const bb=m[2]?(m[2]==='−'?-1:1)*(m[3]===''?1:+m[3]):0;
    const cc=m[4]?(m[4]==='−'?-1:1)*(+m[5]):0;
    coefMax=Math.max(coefMax,Math.abs(aa),Math.abs(bb),Math.abs(cc));
    if(Math.max(Math.abs(aa),Math.abs(bb),Math.abs(cc))>500&&!ex) ex=label+'：系数超过 500（'+t+'）';
    if(!a.every(r=>aa*r*r+bb*r+cc===0)&&!ex) ex=label+'：根不满足方程 '+t;
  }
  ok(eqn>60,label+'：一元二次样本充足（'+eqn+' 题）');
  ok(!ex,label+'：一元二次解 ≤15、系数 ≤500'+(ex?('（'+ex+'）'):''));
  ok(maxHi<=15,label+'：实测最大解 '+maxHi);
  ok(coefMax<=500,label+'：实测最大系数 '+coefMax);
});
/* v4.0.13：一元三次三根都在 ±7 内、互异、非 0 */
(function(){
  let n=0,maxR=-99,minR=99,neg=0,zero=0,dup=0,bad=0;
  for(let i=0;i<1200;i++){
    const q=D.qEq3(); n++;
    if(q.ans.length!==3) bad++;
    const rs=q.ans.map(Number);
    if(new Set(rs).size!==3) dup++;
    rs.forEach(r=>{
      maxR=Math.max(maxR,r); minR=Math.min(minR,r);
      if(r<0) neg++;
      if(r===0) zero++;
    });
    if(!/x³/.test(q.html)||!/= 0$/.test(q.html)) bad++;
  }
  ok(n===1200&&bad===0,'三次方程为 ax³+bx²+cx+d=0 形式');
  ok(maxR<=7&&minR>=-7,'一元三次三个根都在 ±7 内（实测 '+minR+'~'+maxR+'）');
  ok(zero===0,'一元三次不出现 x=0 的送分题');
  ok(dup===0,'一元三次三根互不相同');
  ok(neg>120,'一元三次会出负数解（'+neg+'/'+(n*3)+' 个根）');
})();
/* v4.0.13：三元一次三行 x 系数恒为 1，二三式 y/z 系数 ±3 内 */
(function(){
  const types=D.types;
  ok(!!types[10]&&types[10].includes('sys3')&&types[11].includes('sys3'),'大学/研究生段位仍含三元一次');
  let badX='',badC='',badZ='',n=0;
  for(let i=0;i<3000;i++){
    const q=D.qSys(3,6,{xOne:true}); n++;
    const L=parseSysLines(q);
    if(L.length!==3){ badX='行数 '+L.length; continue; }
    L.forEach((l,idx)=>{
      if(l.charAt(0)!=='x'&&!badX) badX='第'+(idx+1)+'行 x 系数不是 1：'+l;
      const seg=l.replace(/ = -?\d+$/,'');
      const coefs=seg.replace(/−/g,'-').replace(/\s/g,'').split(/(?=[+-])/).filter(s=>s!=='');
      // 逐项解析：首项 x，其后 …y、…z
      let seenY=false,seenZ=false;
      for(const t of coefs){
        const mm=t.match(/^([+-]?)(\d*)([xyz])$/);
        if(!mm){ if(!badC) badC='无法解析 '+l; return; }
        const v=(mm[1]==='-'?-1:1)*(mm[2]===''?1:+mm[2]);
        if(mm[3]==='x'&&v!==1&&!badX) badX='x 系数 '+v+'：'+l;
        if(mm[3]==='y'){ seenY=true; if(Math.abs(v)>3&&!badC) badC='y 系数 '+v+'：'+l; }
        if(mm[3]==='z'){ seenZ=true; if(Math.abs(v)>3&&!badC) badC='z 系数 '+v+'：'+l; }
      }
      if(!seenY&&!badZ) badZ='缺少 y 项：'+l;
      if(!seenZ&&!badZ) badZ='缺少 z 项：'+l;
    });
  }
  ok(n===3000,'qSys(xOne) 样本 3000 题');
  ok(!badX,'三元一次三行 x 系数全为 1'+(badX?('（'+badX+'）'):''));
  ok(!badC,'二三式 y/z 系数不超过 ±3'+(badC?('（'+badC+'）'):''));
  ok(!badZ,'三元一次三项齐全（无缺项）'+(badZ?('（'+badZ+'）'):''));
  // 真实出题也要满足
  let bad=0;
  [3400,4200,5000,6500,8000].forEach(c=>{
    for(let i=0;i<800;i++){
      const q=R.genQuestion(c);
      if(q.kind!=='sys'||q.ans.length!==3) continue;
      parseSysLines(q).forEach(l=>{ if(l.charAt(0)!=='x') bad++; });
    }
  });
  ok(bad===0,'实战三元一次三行均以 x 开头（'+bad+' 处异常）');
})();
/* 二元一次减速 20% */
ok(D.SYS2_SLOW===0.2,'二元一次减速比例 20%');
(function(){
  const S=D.state; const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false; S.q={kind:'sys',n:2,ans:['1','2']};
  ok(D.sys2Slow()===true,'二元一次未解出 → 触发减速');
  ok(Math.abs(D.slowFactor()-0.8)<1e-9,'二元一次推进倍率 0.8（放缓 20%）');
  S.locked=true;
  ok(D.sys2Slow()===false,'二元一次已解出 → 不减速');
  S.locked=false; S.q={kind:'sys',n:3,ans:['1','2','3']};
  ok(D.sys2Slow()===false,'三元一次不算二元');
  S.q={kind:'sys',n:2,ans:['1','2'],html:'<span class="sys-line">x = 1</span>'};
  ok(D.sys2Slow()===true&&Math.abs(D.slowFactor()-0.8)<1e-9,'初一 sys1x（两答案）同样按二元减速');
  S.q=save.q; S.locked=save.locked; S.active=save.active;
})();
/* 真实题目：初一/初二/初三/高中出到二元一次时倍率应为 0.8 */
[1700,1900,2200,2500].forEach(c=>{
  const S=D.state; const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false;
  let hit=0,bad=0;
  for(let i=0;i<400;i++){
    const q=R.genQuestion(c);
    if(q.kind!=='sys') continue;
    S.q=q;
    const f=D.slowFactor();
    hit++;
    const want=(q.ans.length===2&&q.n===2)?0.8:(q.ans.length===2?0.8:0.4);
    if(Math.abs(f-want)>1e-9) bad++;
  }
  S.q=save.q; S.locked=save.locked; S.active=save.active;
  ok(hit>0&&bad===0,'杯 '+c+'：方程组倍率与元数匹配（'+hit+' 题）');
});

/* ---------------- 6. 公式与规则源码断言 ---------------- */
const J=H;ok(J.includes('function qGain(sec,wrong)'),'得分函数 qGain');
ok(J.includes('const TRI_SLOW=0.6;'),'减速系数 TRI_SLOW=0.6');
ok(J.includes('const EQ3_SLOW=0.15;'),'减速系数 EQ3_SLOW=0.15');
ok(J.includes('S.vt+=dt*slowFactor();'),'虚拟时间按 slowFactor 推进');
ok(J.includes('if(triSlow()) return 1-TRI_SLOW;')&&J.includes('if(eq3Slow()) return 1-EQ3_SLOW;'),'slowFactor：三元 0.4 / 三次 0.85');
ok(J.includes('const SYS2_SLOW=0.2;'),'减速系数 SYS2_SLOW=0.2');
ok(J.includes('if(sys2Slow()) return 1-SYS2_SLOW;'),'slowFactor：二元 0.8');
ok(J.includes('const ROOT_CAP=[30,15,3];'),'解上限表 ROOT_CAP');
ok(J.includes('const hiMax=Math.min(rmax,ROOT_CAP[0]);'),'二次方程大根 ≤30');
ok(J.includes('const loCap=Math.min(hi-1,ROOT_CAP[1]);'),'二次方程小根 ≤15');
ok(J.includes('let r1=ri(-EQ3_CAP,EQ3_CAP), r2=ri(-EQ3_CAP,EQ3_CAP), r3=ri(-EQ3_CAP,EQ3_CAP);'),'三次方程三根都在 ±7 内');
ok(J.includes('q.cubic=true;'),'一元三次题带 cubic 标记');
ok(J.includes('for(let j=0;j<n;j++) row.push(1);'),'全 1 式系数直接生成 1');
ok(!/function\s+(reduceRow|normalizeSys|gcd)/.test(modSrc),'没有靠约分凑 1 的化简逻辑');
ok(J.includes('while(f.nextT<=S.vt'),'对手推进改用虚拟时间轴');
ok(J.includes('while(p.nextT<=S.vt'),'传奇 AI 推进改用虚拟时间轴');
ok(J.includes('S.elapsed=0; S.lastEl=0; S.round=0; S.vt=0;'),'开局重置虚拟时间');
ok(J.includes("case 'sys3': return qSys(3,5,{xOne:true,posAll:true});"),'三元一次：答案 0~5、三行 x 系数全 1、12 项全正');
ok(J.includes("case 'sys2s': return qSys(2,12,{xPos:true});")&&J.includes("case 'sys2m': return qSys(2,15,{xPos:true});"),'二元一次：x 项系数为正、答案 ≤15');
ok(J.includes('const EQ3_CAP=7;'),'一元三次解上限常量 EQ3_CAP=7');
ok(J.includes('poly3Text(a,-a*s1,a*s2,-a*s3)'),'一元三次按 ax³+bx²+cx+d 展开');
ok(J.includes("labels:['x₁','x₂','x₃']"),'一元三次三个答案框');
ok(J.includes('const EQ_COEF_CAP=500;'),'一元二次系数上限常量 500');
ok(J.includes('Math.max(800,Math.min(1600,Math.round(1600-(t+4*w)*40)))'),'得分 1600-(用时+4错)*40，下限 800');
ok(J.includes('const gain=qGain(t,S.wrong);'),'玩家每题得分走 qGain');
ok(!J.includes('2000-(t+4*S.wrong)*80'),'旧 2000/80 公式已移除');
ok(J.includes('return qGain(sec,0);'),'AI 每题得分同样走 qGain');
ok(J.includes('const node=clamp(50+lead/40,0,100)'),'拔河条：每领先 40 分右移 1%');
ok(J.includes('S.leadMe>=10'),'连续领先达到 KO 点 10 秒判胜');
ok(J.includes('S.koNeed=killLeadOf(cups)'),'高中起 KO 点改为 3000');
ok(J.includes('function killLeadOf(cups)')&&J.includes('return posOf(cups).t>=3?3000:2000;'),'killLeadOf 段位判定');
ok(J.includes('sec>=5'),'领先满 5 秒开始 5-4-3-2-1 闪烁');
ok(J.includes('S.limit=S.legend?220:(posOf(cups).t>=3?180:120)'),'倒计时 2 分钟 / 高中以上 3 分钟');
ok(J.includes('function koTrophy(sec)'),'速胜奖杯函数');
ok(J.includes('Math.max(1,Math.round(60-t/10))'),'速胜奖杯 = 60 − 用时÷10');
ok(J.includes('const t=Math.max(0,Number(sec||0));'),'用时取非负秒数');
ok(J.includes('delta=koTrophy(S.elapsed)'),'速胜用本局总用时计杯');
ok(J.includes('const foeGain=koTrophy(S.elapsed)'),'对方速胜同样按总用时');
ok(!J.includes('Math.round((60-Number(elapsed||0))/10)'),'旧 (60-用时)/10 公式已移除');
ok(!J.includes('Math.max(1,Math.round(60-Number(sec||0)))'),'旧 60-用时(秒) 公式已移除');
ok(!J.includes('function winSec('),'不再按「拿下领先那一刻」计时');
ok(J.includes('function winTrophy(lead,need)'),'拼分奖杯函数 winTrophy');
ok(J.includes('if(need>=3000&&lead>=2000) return 42;'),'高中起领先 2000~3000 拼分固定 +42');
ok(J.includes('clamp(Math.round(42-(2000-lead)/100),1,42)'),'拼分奖杯上限 42');
ok(J.includes('LOSS_K'),'失败扣对方所得 ×k');
ok(/LOSS_K=\[0,0\.4,0\.7,0\.9,1,1\.05,1\.1\]/.test(J),'k 值表 0/0.4/0.7/0.9/1/1.05/1.1');
ok(/LEGEND_DELTA=\[32,25,10,3,0,-8,-15,-25,-30,-40\]/.test(J),'传奇名次奖杯表');
ok(J.includes('LEGEND_EXTRA=[1,1,1,1,2,2,3,3,4,4]'),'每 +400 杯名次追加扣杯表');
ok(D.legendDelta(10000,1)===32&&D.legendDelta(10000,10)===-40,'10000 杯沿用基础名次表');
ok(D.legendDelta(10400,1)===31&&D.legendDelta(10400,4)===2&&D.legendDelta(10400,5)===-2&&D.legendDelta(10400,9)===-34,'+400 杯按名次额外扣杯');
ok(D.legendDelta(12000,1)===27&&D.legendDelta(12000,3)===5,'+2000 杯继续叠加');
ok(D.legendDelta(20000,1)===20&&D.legendDelta(20000,2)===15&&D.legendDelta(20000,3)===0,'前三名保底 +20/+15/0');
ok(D.legendDelta(20000,10)===-140,'末位可掉到 -140');
ok(D.winTrophy(2000,3000)===42&&D.winTrophy(2500,3000)===42&&D.winTrophy(2999,3000)===42,'高中起 2000~3000 拼分都 +42');
ok(D.winTrophy(1000,2000)===32&&D.winTrophy(2000,2000)===42,'低段拼分公式不变');
ok(D.killLeadOf(2400)===2000&&D.killLeadOf(3400)===3000,'高中起 KO 点 3000');
ok(J.includes('k*(1+0.15*m)'),'对手平均速率 k+0.15km');
ok(J.includes('g*(1+0.2*n)'),'每题用时 1/(g+0.2gn)');
ok(J.includes('clamp(gauss(),-5,5)'),'正态随机 m/n 截断在 ±5');
ok(J.includes('AFK'),'占位');
ok(J.includes('3400+Math.round((d.cups-3400)/2)'),'赛季重置 3400+x/2');
ok(J.includes('Math.min(7500,3400+'),'重置后上限 7500');
ok(J.includes('SEASON_LOCK_MS=5*60*1000'),'更新前 5 分钟禁止匹配');
ok(J.includes('if(d.cups>=3400)'),'低于 3400 不受影响');
ok(J.includes('d.ever[7]=false'),'新赛季可重新触发最强大脑升段动画');
ok(J.includes('i*500'),'结算五项间隔 0.5 秒');
ok(J.includes('setTimeout(()=>tierUpAnim'),'升大段位播放砸屏动画');
ok(J.includes('1500'),'升段动画清屏 1.5 秒后砸下');
ok(J.includes('恭喜！您升级到更高的段位了！您现在的段位是：'),'升段文案');
ok(J.includes('正在连接……')&&J.includes('正在寻找对手……'),'匹配大字文案');
ok(J.includes('加油！干掉他！'),'猫咪开局台词');
ok(J.includes('离赛季结束还有'),'赛季剩余文案');
ok(J.includes('查看历史战绩'),'历史战绩入口');
ok(J.includes('排名：'),'传奇模式排名文案');
ok(J.includes('const ROUNDS=[60,80,100,120,140,160,180,200]'),'传奇 1 分钟 + 8×20 秒');
ok(J.includes('Math.random()<0.5) return \'用户\''),'对手昵称 50% 用户xxxx****');

/* ---------------- 7. UI 结构 ---------------- */
['rankedEntry','rankedScreen','rlIcon','rlRibbon','rlCupFill','rlFightBtn','rlSeasonLine',
 'rlHistoryBtn','rankedResultScreen','rrTitle','rrMyRow','rrFoeRow','rrCupRow','rrProgRow',
 'rrTierIcon','rrFill','rrNum','rrBackBtn','rankedHud','rkClock','rkMeAva','rkFoeAva',
 'rkTug','rkTugBlue','rkTugNode','rkMePts','rkFoePts','rkRank','rkBoxes',
 'mmOverlay','mmText','rkHistoryModal','rkHistoryList','tierUpOverlay','tierUpIcon','tierUpFlash','tierUpText']
  .forEach(id=>ok(H.includes('id="'+id+'"'),'存在元素 #'+id));
ok(!H.includes('id="rankedFightSkip"'),'无测试残留元素');
ok(/\.game-screen\.ranked \.pause-btn/.test(H),'排位战隐藏暂停键');
ok(/\.game-screen\.ranked \.life-bar-wrap/.test(H),'排位战隐藏血条');
ok(/\.game-screen\.ranked \.game-header/.test(H),'排位战隐藏题号/得分栏');
ok(/\.game-screen\.ranked\.legend \.rh-row\{display:none;\}/.test(H),'传奇模式隐藏头像与拔河条');
ok(/\.mm-overlay\{position:fixed;inset:0/.test(H),'匹配动画全屏覆盖');
ok(/\.tierup\{position:fixed/.test(H),'升段动画全屏覆盖');
ok(/@keyframes tierSlam/.test(H),'砸屏关键帧');
ok(/\.tug-blue\{/.test(H)&&/\.tug-node\{/.test(H),'拔河条蓝红与固定点');
ok(!/spawnStars/.test(modSrc),'排位战不触发星星特效');
ok(!/pauseBtn/.test(modSrc),'排位战模块不引用暂停键');

ok(J.includes("kind==='quit-lose'"),'中途退出判负结算分支');
ok(J.includes("title='中途退出 · 判负'"),'退出结算标题');
ok(J.includes('function quitBattle('),'退出入口函数');
ok(H.includes('id="rkQuit"'),'对局内退出按钮');
ok(/id="rkQuit"[^>]*>[^<]*<\/button>/.test(H),'退出按钮为可点击按钮');
ok(J.includes('function markPending('),'开局登记待结算标记');
ok(J.includes('d.pending=null;                     // 正常结算 → 清除待结算标记'),'正常结算清除标记');
ok(J.includes('function settleAbandoned('),'启动时补判负');
ok(J.includes('delta=legendDelta(before,rank);'),'传奇中途退出按名次表（含追加扣杯）');
ok(J.includes('if(el-(S._pendT||0)>2)'),'对局中每 2 秒刷新待结算标记');

ok(J.includes('problemText.className=(q.kind===\'sys\')?\'problem sys-problem\':\'problem\''),'排位战题面沿用一般模式类名');
ok(J.includes('<span class="sys-line">'),'方程组题面用 .sys-line 等宽行');
ok(!J.includes('rk-sysline'),'不再使用自造的 rk-sysline 类');
console.log('v4.0.13 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
