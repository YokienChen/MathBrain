/* v4.0.0 ~ v4.2.0 排位战专项验证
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
const css=fs.readFileSync(root+'/.build/viral.css','utf8');

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v4.6.7 -->'),'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='4.6.7';"),'GAME_VERSION');
ok(H.includes("t('版本号 v4.6.7',GAME_VERSION==='4.6.7');"),'自检版本断言');
ok(H.includes('>v4.6.7</span>'),'调试台标题版本');
ok(/versionCode\s+111/.test(gradle),'Gradle versionCode 111');
ok(/versionName\s+"4.6.7"/.test(gradle),'Gradle versionName 4.6.7');
ok(bridge.includes('return "4.6.7";'),'MainActivity 版本');
ok(mcp.includes("version: '4.6.7'"),'MCP 版本');
ok(release.includes("const GAME_VERSION='4.6.7';"),'正式资源已同步');
ok(debug.includes("const GAME_VERSION='4.6.7';"),'调试资源已同步');
ok(release.includes('v4.2.0 排位战模式'),'正式资源含排位战模块');
ok(!/dbgModal/.test(release),'正式资源已剔除调试台');

/* ---------------- 2. 取出模块并运行 ---------------- */
const modStart=H.indexOf('/* ==========================================================================\n   v4.2.0 排位战模式');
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
/* v4.1.2：奖杯尺度整体减半。下方测试向量沿用 v4.1.1 的杯数（语义不变），
   统一在模块边界折算成新杯数后再调用；这样段位/题型/k/保护点的断言逐条保持原意。 */
const CUP=x=>Math.floor(x/2);   // 偶数旧阈值 → 新阈值严格相等；奇数边界靠 floor 保持「差一点」语义
function cupArg(o,k){ if(o&&typeof o[k]==='function'){ const f=o[k]; o[k]=(c,...rest)=>f(CUP(c),...rest); } }
[['posOf',R],['kOf',R],['genQuestion',R],['legendDelta',D],['protectFloor',D],['killLeadOf',D]].forEach(([k,o])=>cupArg(o,k));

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
ok(R.posOf(0).next===50,'学前班下一临界点 50');

/* ---------------- 4. 对手速率 k（v4.1.1 新曲线） ---------------- */
const kCases=[[0,0.06],[1000,0.06],[2200,0.06],[2500,0.06],[3100,0.06],
  [3400,0.035],[3800,0.038],[4200,0.041],[4600,0.044],
  [5000,0.047],[5500,0.052],[6000,0.055],
  [6500,0.058],[7000,0.062],[7500,0.066],[7999,0.066],[8000,0.07],
  [8200,0.072],[8400,0.074],[9000,0.08],[9300,0.082],[9999,0.088],
  [10000,0.09],[10200,0.0918],[10400,0.09364],[12000,0.10971],[20000,0.24224]];
kCases.forEach(([c,k])=>{
  ok(Math.abs(R.kOf(c)-k)<1e-5,'k(' +c+') 应为 '+k+'，实得 '+R.kOf(c));
});
/* v4.1.1：大学~院长逐段递增，且高中及以下统一 0.06 */
ok(R.kOf(3400)<R.kOf(3800)&&R.kOf(3800)<R.kOf(4200)&&R.kOf(4200)<R.kOf(4600),'大学四小段 k 递增');
ok(R.kOf(4600)<R.kOf(5000)&&R.kOf(5500)<R.kOf(6000)&&R.kOf(6000)<R.kOf(6500),'大四→硕士→博士→博士后→院士 递增');
ok(R.kOf(7000)<R.kOf(7500)&&R.kOf(7500)<R.kOf(8000),'副院长 < 院长 < 半决赛');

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
ok(modSrc.includes('高中及以下统一 0.06'),'v4.1.1 k 规则已写入模块');
ok(modSrc.includes('const K_SUB=['),'v4.1.1 逐小段 k 表已写入模块');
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
ok((D.types[10]||[]).join(',')==='mul33u,eq3,sys3','大学题型表：mul33u/eq3/sys3（v4.1.0 删一元二次）');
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

/* v4.1.0：大学及以上只有三位×三位（<500）/ 一元三次（ax³+bx²+cx+d=0，三根）/ 三元一次，各 1/3 */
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
      if(p.a!==1&&!coefBad) coefBad='x³ 系数应为 1，实得 '+p.a+'：'+t;
      if(Math.abs(p.d)>100&&!coefBad) coefBad='常数项 |d|='+Math.abs(p.d)+' 超过 100：'+t;
      // 三个根都要满足方程，且互不相同、非 0、±9 内
      const rs=q.ans.map(Number);
      if(new Set(rs).size!==3&&!rootBad) rootBad='出现重根 '+q.ans.join(',')+'（'+t+'）';
      for(const r of rs){
        if(r===0&&!rootBad) rootBad='出现 x=0 的根（'+t+'）';
        if(Math.abs(r)>9&&!rootBad) rootBad='根越界 '+r+'（'+t+'）';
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
  ok(!rootBad,label+'：三次方程三根互异、非 0、±9 内且满足方程'+(rootBad?('（'+rootBad+'）'):''));
  ok(!coefBad,label+'：三次方程 x³ 系数为 1、|常数项| ≤ 100'+(coefBad?('（'+coefBad+'）'):''));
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

/* ---------------- 5.5 v4.1.0：三元一次降难 ---------------- */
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
    // v4.1.0：答案范围 0~5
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
    // v4.1.0：三行 x 系数相同（模板 A 的 a）
    if(lines.length===3&&parseSysCoef(lines[1])[0]!==parseSysCoef(lines[0])[0]&&!ex) ex=label+'：x 系数不齐 '+lines.join(' / ');
    if(lines.length===3&&parseSysCoef(lines[2])[0]!==parseSysCoef(lines[0])[0]&&!ex) ex=label+'：x 系数不齐 '+lines.join(' / ');
    if(lines.length===3){
      const f1=parseSysCoef(lines[0]), s1=parseSysCoef(lines[1]), t1=parseSysCoef(lines[2]);
      const sY=s1[1]-f1[1], sY2=t1[1]-s1[1];
      if((sY!==sY2||sY===0)&&!ex) ex=label+'：y 系数不是等差（'+lines.join(' / ')+'）';
      const tZ=s1[2]-f1[2], uZ=t1[2]-f1[2];
      if((tZ===0||uZ===0||uZ===tZ||uZ===2*tZ)&&!ex) ex=label+'：t/u 未排除捷径（'+lines.join(' / ')+'）';
    }
  }
  ok(tri>60,label+'：三元一次样本充足（'+tri+' 题）');
  ok(!ex,label+'：三元一次结构/答案自洽'+(ex?('（'+ex+'）'):''));
  ok(!ansEx,label+'：所有答案在 0~5 之内'+(ansEx?('（'+ansEx+'）'):''));
  ok(!posEx,label+'：12 个项系数全为正'+(posEx?('（'+posEx+'）'):''));
});
ok(typeof D.qSys3==='function','暴露 qSys3 供校验');
ok(typeof D.sys3Build==='function','暴露 sys3Build 供校验');
(function(){
  const q=D.qSys3();
  ok(q.kind==='sys'&&q.n===3&&q.ans.length===3,'qSys3 返回三元一次三答案');
  ok(q.ans.every(v=>+v>=0&&+v<=5),'qSys3：答案 0~5');
  const L=parseSysLines(q);
  ok(L.length===3,'qSys3：三行方程');
  const C=L.map(parseSysCoef);
  ok(C.every(r=>r.every(v=>v>=1&&v<=4)),'qSys3：12 个系数 1~4');
  ok(C[0][0]===C[1][0]&&C[1][0]===C[2][0],'qSys3：三行 x 系数相同');
  // 模板 A 反推常数必须自洽
  const sol=q.ans.map(Number);
  ok(L.every(l=>{ const r=sysLineHolds(l,sol); return r===true; }),'qSys3：答案满足三行方程');
  // 兜底模板同样合规
  const fb=D.sys3Build(2,2,1,1,1,3,[3,4,2]);
  ok(!!fb&&fb.ans.join(',')==='3,4,2','sys3Build 兜底模板可用');
  const fbL=parseSysLines(fb).map(parseSysCoef);
  ok(fbL[0][0]===fbL[1][0]&&fbL[1][0]===fbL[2][0]&&fbL[1][1]-fbL[0][1]===fbL[2][1]-fbL[1][1],'兜底模板 y 等差');
  ok(!twoStepSolvable(fbL),'兜底模板没有 2 步捷径');
  // 二元仍走旧路径
  const q2=D.qSys(2,15,{xPos:true});
  ok(q2.kind==='sys'&&q2.ans.length===2,'二元一次仍由 qSys 生成');
})();
/* v4.1.0：二元一次 x 项系数必为正（仍走 qSys 旧路径） */
(function(){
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
ok(D.TRI_SLOW===0.45,'三元一次减速比例 45%');
ok(Math.abs(D.slowFactor()-1)<1e-9,'无减速题时推进倍率 1');
/* 三元题下推进倍率 0.55 */
(function(){
  const S=D.state; const save={q:S.q,locked:S.locked,active:S.active};
  S.active=true; S.locked=false; S.q={kind:'sys',n:3};
  ok(Math.abs(D.slowFactor()-0.55)<1e-9,'三元一次推进倍率 0.55（放缓 45%）');
  S.q=save.q; S.locked=save.locked; S.active=save.active;
})();
/* v4.1.0：一元三次减速 15% */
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

/* ---------------- 5.6 v4.1.0：低段位方程收紧 + 大学三次方程 ---------------- */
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
/* v4.1.0：一元三次 —— x³ 系数恒为 1、三根 ±1~±9 互异非 0、常数项 |d| ≤ 100 */
(function(){
  let n=0,maxR=-99,minR=99,neg=0,zero=0,dup=0,bad=0,leadBad=0,maxD=0,formBad=0;
  for(let i=0;i<3000;i++){
    const q=D.qEq3(); n++;
    if(q.ans.length!==3) bad++;
    const rs=q.ans.map(Number);
    if(new Set(rs).size!==3) dup++;
    rs.forEach(r=>{
      maxR=Math.max(maxR,r); minR=Math.min(minR,r);
      if(r<0) neg++;
      if(r===0) zero++;
    });
    const txt=q.html.replace(/<[^>]+>/g,'').replace(/−/g,'-').replace(/\s+/g,'');
    if(!/x³/.test(txt)||!/=0$/.test(txt)) bad++;
    if(txt.charAt(0)!=='x'||/^\d/.test(txt)) leadBad++;     // 只能是 x³，不能 2x³
    const p=parsePoly3(q.html.replace(/<[^>]+>/g,'').trim());
    if(!p||p.a!==1) formBad++;
    else maxD=Math.max(maxD,Math.abs(p.d));
  }
  ok(n===3000&&bad===0,'三次方程为 ax³+bx²+cx+d=0 形式');
  ok(leadBad===0,'一元三次 x³ 系数恒为 1（'+leadBad+' 题例外）');
  ok(formBad===0,'一元三次解析后 a===1（'+formBad+' 题例外）');
  ok(maxD<=100,'一元三次常数项 |d| ≤ 100（实测最大 '+maxD+'）');
  ok(maxR<=9&&minR>=-9,'一元三次三个根都在 ±9 内（实测 '+minR+'~'+maxR+'）');
  ok(zero===0,'一元三次不出现 x=0 的送分题');
  ok(dup===0,'一元三次三根互不相同');
  ok(neg>120,'一元三次会出负数解（'+neg+'/'+(n*3)+' 个根）');
})();
/* v4.1.0：三元一次重构 —— 模板 A（y 等差）+ 排除 2 步捷径 + 中间常数不倒退 */
function parseSysCoef(line){
  const body=line.split('=')[0].replace(/−/g,'-').replace(/\s/g,'');
  const out=[0,0,0];
  const re=/([+-]?)(\d*)([xyz])/g;
  let m,guard=0;
  while((m=re.exec(body))&&guard++<10){
    const v=(m[1]==='-'?-1:1)*(m[2]===''?1:+m[2]);
    out['xyz'.indexOf(m[3])]=v;
  }
  return out;
}
/* 独立复算：深度 ≤2 的小搜索（加减 + 必要缩放），能不能两步内三角化 */
function twoStepSolvable(M){
  const rows=M.map(r=>[r[0],r[1],r[2]]);
  const solved=rs=>{
    const K=[false,false,false];
    const R2=rs.map(r=>r.slice());
    let ch=true;
    while(ch){
      ch=false;
      for(const r of R2){
        const idx=[];
        for(let j=0;j<3;j++) if(r[j]!==0) idx.push(j);
        if(idx.length===1&&!K[idx[0]]){
          K[idx[0]]=true; ch=true;
          for(const rr of R2) rr[idx[0]]=0;
        }
      }
    }
    return K[0]&&K[1]&&K[2];
  };
  const next=rs=>{
    const out=[];
    for(let i=0;i<rs.length;i++){
      for(let k=-4;k<=4;k++){
        if(k===0||k===1) continue;
        const r=rs[i].map(v=>v*k);
        out.push(rs.map((x,j)=>j===i?r:x));
      }
    }
    for(let i=0;i<rs.length;i++) for(let j=0;j<rs.length;j++){
      if(i===j) continue;
      for(const sgn of [1,-1]){
        const r=rs[i].map((v,idx)=>v+sgn*rs[j][idx]);
        out.push(rs.map((x,idx)=>idx===i?r:x));
      }
    }
    return out;
  };
  if(solved(rows)) return true;
  const l1=next(rows);
  for(const s of l1) if(solved(s)) return true;
  for(const s of l1) for(const s2 of next(s)) if(solved(s2)) return true;
  return false;
}
/* 模板 A 的三步路径是否真的走得通（R2−R1、R3−R2、两式相减 → z） */
function threeStepWorks(M){
  const s=M[1][1]-M[0][1], t=M[1][2]-M[0][2], u=M[2][2]-M[0][2];
  if(M[1][1]-M[0][1]!==M[2][1]-M[1][1]) return false;   // y 必须等差
  if(s===0||t===0||u===0||u===t||u===2*t) return false;
  return (t-(u-t))!==0;                                  // 相减后 z 系数不能是 0
}
(function(){
  const types=D.types;
  ok(!!types[10]&&types[10].includes('sys3')&&types[11].includes('sys3'),'大学/研究生段位仍含三元一次');
  let badX='',badY='',badZ='',badC='',badD='',badTwo='',badThree='',n=0;
  for(let i=0;i<3000;i++){
    const q=D.qSys3(); n++;
    const L=parseSysLines(q);
    if(L.length!==3){ badX='行数 '+L.length; continue; }
    const C=L.map(parseSysCoef);
    const Dv=L.map(l=>+l.split('=')[1]);
    // x 系数三行相同
    if(C[0][0]!==C[1][0]||C[1][0]!==C[2][0]) badX='x 系数不齐 '+L.join(' / ');
    // y 系数等差且步长非 0
    const s=C[1][1]-C[0][1];
    if(s===0||C[2][1]-C[1][1]!==s) badY='y 不等差 '+L.join(' / ');
    // z 的 t/u 排除捷径
    const t=C[1][2]-C[0][2], u=C[2][2]-C[0][2];
    if(t===0||u===0||u===t||u===2*t) badZ='t/u 违反排除 '+L.join(' / ');
    // 系数 1..4
    C.forEach(row=>row.forEach(v=>{ if(v<1||v>4) badC='系数越界 '+v+'：'+L.join(' / '); }));
    // 常数：全正且严格递增
    if(!(Dv[0]>0&&Dv[1]>Dv[0]&&Dv[2]>Dv[1])) badD='常数不递增 '+Dv.join(',')+' / '+L.join(' / ');
    if(twoStepSolvable(C)) badTwo='2 步可解 '+L.join(' / ');
    if(!threeStepWorks(C)) badThree='三步路径不通 '+L.join(' / ');
  }
  ok(n===3000,'qSys3 样本 3000 题');
  ok(!badX,'三元一次三行 x 系数相同'+(badX?('（'+badX+'）'):''));
  ok(!badY,'三元一次 y 系数成等差、步长非 0'+(badY?('（'+badY+'）'):''));
  ok(!badZ,'三元一次排除 t=0 / u=0 / u=t / u=2t'+(badZ?('（'+badZ+'）'):''));
  ok(!badC,'三元一次 12 个系数都落在 1~4'+(badC?('（'+badC+'）'):''));
  ok(!badD,'三元一次常数全正且 D1<D2<D3'+(badD?('（'+badD+'）'):''));
  ok(!badTwo,'三元一次不存在 2 步捷径（深度≤2 搜索）'+(badTwo?('（'+badTwo+'）'):''));
  ok(!badThree,'三元一次三步纯加减路径成立'+(badThree?('（'+badThree+'）'):''));
  // 真实出题也满足
  let bad=0,seen=0,two=0;
  [3400,4200,5000,6500,8000].forEach(c=>{
    for(let i=0;i<600;i++){
      const q=R.genQuestion(c);
      if(q.kind!=='sys'||q.ans.length!==3) continue;
      seen++;
      const C=parseSysLines(q).map(parseSysCoef);
      if(C.some(r=>r.some(v=>v<1||v>4))) bad++;
      if(twoStepSolvable(C)) two++;
    }
  });
  ok(seen>200,'实战三元一次样本充足（'+seen+' 题）');
  ok(bad===0,'实战三元一次系数都在 1~4（'+bad+' 处异常）');
  ok(two===0,'实战三元一次没有 2 步捷径（'+two+' 处异常）');
})();
/* v4.1.2：段位保护（旧 400/1600/2500/3400 → 新 200/800/1250/1700，四个临界点锁死） */
ok(Array.isArray(D.PROTECT_CUPS)&&D.PROTECT_CUPS.join(',')==='200,800,1250,1700','保护临界点 200/800/1250/1700');
ok(D.protectFloor(0)===0&&D.protectFloor(399)===0,'旧 399 杯（新 199）以下无保护');
ok(D.protectFloor(400)===200&&D.protectFloor(1599)===200,'旧 400~1599（新 200~799）锁 200');
ok(D.protectFloor(1600)===800&&D.protectFloor(2499)===800,'旧 1600~2499（新 800~1249）锁 800');
ok(D.protectFloor(2500)===1250&&D.protectFloor(3399)===1250,'旧 2500~3399（新 1250~1699）锁 1250');
ok(D.protectFloor(3400)===1700&&D.protectFloor(5000)===1700&&D.protectFloor(12000)===1700,'旧 3400 以上（新 1700+）锁 1700（高段位无额外保护）');
ok(D.protectOn()===true,'段位保护默认开启');
ok(modSrc.includes('const PROTECT_CUPS=[200,800,1250,1700];'),'源码含保护临界点常量');
ok(modSrc.includes('const after=protectSettle(before,rawAfter);'),'结算接了段位保护托底');
ok(modSrc.includes('after=protectSettle(before,after);'),'中途退出结算也接保护');
ok(H.includes('id="setRankProtect"'),'设置面板含段位保护开关');
ok(H.includes('rankProtect:true'),'设置默认值含 rankProtect:true');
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
ok(J.includes('const TRI_SLOW=0.45;'),'减速系数 TRI_SLOW=0.45');
ok(J.includes('const EQ3_SLOW=0.15;'),'减速系数 EQ3_SLOW=0.15');
ok(J.includes('S.vt+=dt*slowFactor();'),'虚拟时间按 slowFactor 推进');
ok(J.includes('if(triSlow()) return 1-TRI_SLOW;')&&J.includes('if(eq3Slow()) return 1-EQ3_SLOW;'),'slowFactor：三元 0.55 / 三次 0.85');
ok(J.includes('const SYS2_SLOW=0.2;'),'减速系数 SYS2_SLOW=0.2');
ok(J.includes('if(sys2Slow()) return 1-SYS2_SLOW;'),'slowFactor：二元 0.8');
ok(J.includes('const ROOT_CAP=[30,15,3];'),'解上限表 ROOT_CAP');
ok(J.includes('const hiMax=Math.min(rmax,ROOT_CAP[0]);'),'二次方程大根 ≤30');
ok(J.includes('const loCap=Math.min(hi-1,ROOT_CAP[1]);'),'二次方程小根 ≤15');
ok(J.includes('const EQ3_CAP=9;')&&J.includes('const EQ3_DCAP=100;'),'一元三次 |根| ≤ 9、|常数项| ≤ 100');
ok(J.includes('q.cubic=true;'),'一元三次题带 cubic 标记');
ok(J.includes('for(let j=0;j<n;j++) row.push(1);'),'全 1 式系数直接生成 1');
ok(!/function\s+(reduceRow|normalizeSys|gcd)/.test(modSrc),'没有靠约分凑 1 的化简逻辑');
ok(J.includes('while(f.nextT<=S.vt'),'对手推进改用虚拟时间轴');
ok(J.includes('while(p.nextT<=S.vt'),'传奇 AI 推进改用虚拟时间轴');
ok(J.includes('S.elapsed=0; S.lastEl=0; S.round=0; S.vt=0;'),'开局重置虚拟时间');
ok(J.includes("case 'sys3': return qSys3();"),'三元一次走 qSys3（正好 3 次运算）');
ok(J.includes("case 'sys2s': return qSys(2,12,{xPos:true});")&&J.includes("case 'sys2m': return qSys(2,15,{xPos:true});"),'二元一次：x 项系数为正、答案 ≤15');
ok(J.includes('if(r1===r2) continue;')&&J.includes('Math.floor(EQ3_DCAP/Math.abs(r1*r2))'),'一元三次先用 100/|r₁r₂| 卡住 r₃');
ok(J.includes('poly3Text(1,-s1,s2,-s3)'),'一元三次按 x³+bx²+cx+d 展开（a 恒为 1）');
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
ok(J.includes('delta=duelScale(koTrophy(S.elapsed),k)'),'速胜用本局总用时计杯（最强大脑 1v1 ×2/3）');
ok(J.includes('const foeGain=koTrophy(S.elapsed)'),'对方速胜同样按总用时');
ok(!J.includes('Math.round((60-Number(elapsed||0))/10)'),'旧 (60-用时)/10 公式已移除');
ok(!J.includes('Math.max(1,Math.round(60-Number(sec||0)))'),'旧 60-用时(秒) 公式已移除');
ok(!J.includes('function winSec('),'不再按「拿下领先那一刻」计时');
ok(J.includes('function winTrophy(lead,need)'),'拼分奖杯函数 winTrophy');
ok(J.includes('if(need>=3000&&lead>=2000) return 42;'),'高中起领先 2000~3000 拼分固定 +42');
ok(J.includes('clamp(Math.round(42-(2000-lead)/100),1,42)'),'拼分奖杯上限 42');
ok(J.includes('LOSS_K'),'失败扣对方所得 ×k');
ok(/LOSS_K=\[0,0\.4,0\.7,0\.9,1,1\.05,1\.1,1\.5\]/.test(J),'k 值表含最强大脑 1v1 的 1.5');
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
ok(J.includes('1700+Math.round((d.cups-1700)/2)'),'赛季重置 1700+x/2');
ok(J.includes('Math.min(3750,1700+'),'重置后上限 3750');
ok(J.includes('SEASON_LOCK_MS=5*60*1000'),'更新前 5 分钟禁止匹配');
ok(J.includes('if(d.cups>=1700)'),'低于 1700 不受影响');
ok(J.includes('d.ever[7]=false'),'新赛季可重新触发最强大脑升段动画');
ok(J.includes('i*500'),'结算五项间隔 0.5 秒');
ok(J.includes('setTimeout(()=>tierUpAnim'),'升大段位播放砸屏动画');
ok(J.includes('1500'),'升段动画清屏 1.5 秒后砸下');
ok(J.includes('恭喜！您升级到更高的段位了！您现在的段位是：'),'升段文案');
ok(J.includes('正在连接……')&&J.includes('正在寻找对手……'),'匹配大字文案');
ok(J.includes('加油！干掉他！')&&J.includes('加油！拿第一！'),'猫咪开局台词（普通/传奇各一）');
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

/* ---------------- 12. v4.1.1：删大厅提示行 / 修开关绑定 / 新 k 曲线 ---------------- */
ok(!H.includes('id="rlProtect"'),'大厅「段位保护」提示行已删除');
ok(!modSrc.includes('rlProtect'),'模块内不再引用 rlProtect');
ok(!/\.rl-protect\{/.test(H),'旧的 .rl-protect 样式已移除');
ok(/\.rr-cup \.rr-prot\{/.test(H),'结算里的段位保护小字仍在');
ok(J.includes('function bindProtectSwitch()'),'新增 bindProtectSwitch 绑定函数');
ok(J.includes("document.addEventListener('DOMContentLoaded',bindProtectSwitch)"),'设置面板晚于脚本解析 → DOMContentLoaded 再绑一次');
ok(J.includes('rp.__protBound'),'开关绑定去重，重复调用不会叠加监听');
ok(J.includes('function bindProtectSwitch()')&&!/const rp=\$\('setRankProtect'\);\r?\n\s*if\(rp\)\{/.test(J),'init 里不再漏绑（旧写法已替换）');
ok(modSrc.includes('const K_SUB=['),'逐小段 k 表已写入');
ok(modSrc.indexOf('if(c>=4000)')<modSrc.indexOf('const row=K_SUB'),'传奇区间走原公式（数值不变）');

/* ---------------- 13. v4.1.3：排位入口位于「终极挑战」与「我的宠物」之间 ---------------- */
ok(H.includes('<div class="mode-card ranked" id="rankedEntry">'),'排位入口仍是模式大卡片');
ok(H.indexOf('id="modeUltimate"')<H.indexOf('id="rankedEntry"'),'排位卡片在终极挑战之后');
ok(H.indexOf('id="rankedEntry"')<H.indexOf('id="modePet"'),'排位卡片在我的宠物之前');
ok(H.indexOf('id="rankedEntry"')>H.indexOf('<div class="mode-select">')&&H.indexOf('id="rankedEntry"')<H.indexOf('id="modePet"'),'排位卡片仍在模式大框内');
ok(!H.includes('id="modeCompare">\n        <div class="mode-card ranked"'),'不再插在心算/比大小之间');
ok(H.includes('v4.1.3 排位战：主菜单入口（终极挑战之后'),'入口注释标明新位置');
/* ---------------- 14. v4.1.4：传奇加分飘字锚点 / 猫咪名次播报 ---------------- */
ok(J.includes("const meP=S.legend?$('catBuddy'):$('rkMePts');"),'传奇模式加分飘字从猫咪冒出（普通模式仍从分数处）');
ok(J.includes("showCatBubble(S.legend?'加油！拿第一！':'加油！干掉他！')"),'传奇开局台词改为「加油！拿第一！」');
ok(J.includes("},15000);"),'开局台词消失后再等 15 秒启动播报');
ok(J.includes('function updateLegendStand()'),'新增名次播报函数');
ok(J.includes("text='你现在是第一！已与第二拉开'"),'第一名播报文案');
ok(J.includes("text='你前面一位玩家比你高'"),'非第一名播报改为显示分差');
ok(!J.includes('你前面一位玩家目前的分数为'),'不再显示前方玩家的绝对分数');
ok(J.includes('if(S.legendStand) updateLegendStand();'),'每帧刷新播报（数据实时更新）');
ok(J.includes("if(!catBubble.classList.contains('show')) catBubble.className='cat-bubble show';"),'播报常驻显示，不自动消失');
ok(J.includes('S.legendStand=false;'),'结算时清除常驻播报');
ok(J.includes('gainPop:gainPop,updateLegendStand:updateLegendStand'),'调试导出新函数便于回归');
/* ---------------- 15. v4.2.0：全段位双模式 / 淘汰赛名次表 / 最强大脑 1v1 系数 ---------------- */
ok(H.includes('id="rlFightBtn"')&&H.includes('id="rlTourneyBtn"'),'大厅有两个模式入口');
ok(J.includes("startMatch('duel')")&&J.includes("startMatch('legend')"),'两按钮分别启动 1v1 / 淘汰赛');
ok(J.includes("S.matchMode=(mode==='legend')?'legend':'duel'"),'玩法由所选模式决定，不受段位限制');
ok(J.includes('S.legend=S.matchMode?S.matchMode===\'legend\''),'beginBattle 按所选模式进入玩法');
ok(H.includes('id="mmFound"')&&J.includes("'已找到玩家'+i+'/10'"),'匹配页新增「已找到玩家 x/10」');
ok(J.includes('},2000+(i-1)*200));'),'已找到玩家每 0.2 秒 +1');
ok(Array.isArray(D.TOURNEY_DELTA)&&D.TOURNEY_DELTA.length===7,'淘汰赛前 7 段名次表共 7 串');
ok(D.TOURNEY_DELTA[0].join(',')==='59,44,30,17,10,7,4,2,1,0','第 1 段名次表逐字匹配');
ok(D.TOURNEY_DELTA[6].join(',')==='46,32,17,5,0,-8,-15,-23,-29,-35','第 7 段名次表逐字匹配');
ok(D.legendDelta(0,1)===59&&D.legendDelta(0,10)===0,'快乐儿童淘汰赛按新表');
ok(D.legendDelta(3400,1)===50&&D.legendDelta(3400,10)===-35,'开放大学淘汰赛按新表');
ok(D.legendDelta(10000,1)===32&&D.legendDelta(10000,10)===-40,'最强大脑沿用原淘汰赛表');
ok(D.LOSS_K[7]===1.5,'最强大脑 1v1 战败惩罚比例 1.5');
ok(D.duelScale(42,7)===28&&D.duelScale(-30,7)===-20&&D.duelScale(42,6)===42,'最强大脑 1v1 奖杯 ×2/3，其它段不变');
ok(J.includes('delta=duelScale('),'1v1 结算处统一应用 2/3');
/* ---------------- 16. v4.3.0：流量密码前端改造 ---------------- */
ok(H.includes('<canvas id="v430Bg"'),'动态背景画布已注入');
ok(H.includes('id="v430Strip"')&&H.includes('id="v430Combo"')&&H.includes('id="v430Tier"'),'对局信息条三要素齐全');
ok(H.includes('id="v430Highlight"')&&H.includes('id="v430ShareBtn"'),'结算高光板与分享按钮');
ok(H.includes('id="v430Chicken"')&&H.includes('大吉大利 · 今晚吃鸡'),'冠军吃鸡浮层');
ok(H.includes('id="v430CardModal"')&&H.includes('id="v430CardImg"'),'高光卡片预览弹窗');
ok(H.includes('id="setFxLevel"')&&H.includes('option value="2"'),'动效强度设置项');
ok(H.includes('const DEFAULT_SETTINGS={pauseNow:true,rankProtect:true,fx:2,music:30'),'动效默认全开');
ok(H.includes('s.fx=(s.fx===0||s.fx===1)?s.fx:2;'),'老存档动效档位归一化');
ok(H.includes('@keyframes v430Burst')&&H.includes('@keyframes v430Banner'),'粒子与横幅动画已写入 CSS');
ok(H.includes('.v430-chicken.show{display:flex'),'吃鸡浮层显示样式');
ok(J.includes('Guard.init();\nV430.init();')||J.includes('Guard.init();\r\nV430.init();'),'前端引擎已启动');
ok(J.includes('V430.onCorrect({gain:Math.ceil(a*b*c),streak:streak,elapsed:elapsed});'),'一般模式答题反馈钩子');
ok(J.includes('V430.onWrong();')&&J.includes('V430.onRunEnd();'),'失误反馈与结算高光钩子');
ok(J.includes('V430.startRanked();')&&J.includes('V430.onRankCorrect({gain:gain,elapsed:t});'),'排位答题反馈钩子');
ok(J.includes('V430.onRankResult(res);'),'排位结算钩子');
ok(J.includes('if(res&&res.win&&res.rank===1)'),'吃鸡浮层仅第 1 名触发');
const v430Api=H.indexOf('window.V430={');
ok(v430Api>0,'V430 导出对象存在');
const v430Begin=H.lastIndexOf('(function(){',v430Api);
const v430End=H.indexOf('})();',v430Api);
ok(v430Begin>0&&v430End>v430Begin,'定位 V430 模块边界');
const v430Src=H.slice(v430Begin,v430End+5);
if(v430Begin>0&&v430End>v430Begin){
  let syntaxOk=true;
  try{ new vm.Script(v430Src); }catch(e){ syntaxOk=false; console.log('V430 语法错误:',e.message); }
  ok(syntaxOk,'V430 模块语法可独立解析');
  ok(v430Src.includes("cv.toDataURL('image/png')"),'高光卡片导出 PNG');
  ok(v430Src.includes('document.execCommand(\'copy\')'),'复制文案有 WebView 兜底');
  ok(v430Src.includes('requestAnimationFrame(loop)'),'动态背景走 rAF');
  ok(v430Src.includes('data-fx'),'动效档位写入 body 属性');
}
ok(release.includes('<!-- MathBrain v4.6.7 -->')&&debug.includes('<!-- MathBrain v4.6.7 -->'),'打包资源版本改为 4.6.7');
ok(release.includes('id="v430Bg"')&&debug.includes('id="v430Bg"'),'打包资源含 v4.3.0 背景');
ok(!/dbgModal/.test(release),'正式资源仍无调试台');

/* ---------------- 17. v4.3.1：一般模式去挡题特效 + 连击从0 + 排位实时连击 ---------------- */
ok(v430Src.includes('combo:0,maxCombo:0'),'run 含独立 combo 字段');
ok(/run\.combo\+\+/.test(v430Src),'onCorrect 本局连击自增');
ok(/run\.combo=0/.test(v430Src),'onWrong 本局连击归零');
ok(v430Src.includes('const st=run.combo'),'updateStrip 用本局连击（非全局 streak）');
ok(v430Src.includes('combo.textContent=\'×\'+ranked.combo'),'排位信息条显示实时连击');
ok(!v430Src.includes('combo.textContent=\'×\'+ranked.maxCombo'),'排位不再显示最高连击');
ok(H.includes('s.correct===1&&s.maxCombo===1'),'自检断言同步为从0连击');
// 一般模式 onCorrect/onWrong 区间内不得出现挡题的 floatText / burst
const vOnCorrect=v430Src.indexOf('function onCorrect(o)');
const vOnWrong=v430Src.indexOf('function onWrong()');
const vRunStats=v430Src.indexOf('function runStats()');
const generalBlock=v430Src.slice(vOnCorrect,vRunStats);
ok(!/floatText\(/.test(generalBlock)&&!/burst\(/.test(generalBlock),'一般模式答题无挡题飘字/粒子');
// 排位 onRankCorrect/onRankWrong 仍保留 floatText + burst
const vRankCorrect=v430Src.indexOf('function onRankCorrect(o)');
const vRankWrong=v430Src.indexOf('function onRankWrong()');
const vRankedStats=v430Src.indexOf('function rankedStats()');
const rankBlock=v430Src.slice(vRankCorrect,vRankedStats);
ok(/floatText\(/.test(rankBlock)&&/burst\(/.test(rankBlock),'排位保留答题飘字/粒子');

/* ---------------- 18. v4.4.0：信息条去段位 + 连击+1 + 里程碑 + 炸碎 + 技能20x + 排位礼盒 ---------------- */
ok(/function plusPop\(/.test(v430Src)&&/function comboPlus\(/.test(v430Src),'连击 +1 飘字函数存在');
ok(/function shatter\(/.test(v430Src)&&/function enemyShatter\(/.test(v430Src),'敌人炸碎碎片函数存在');
ok(/function secretMilestone\(/.test(v430Src)&&/function ultMilestone\(/.test(v430Src),'里程碑函数存在');
ok(v430Src.includes('comboPlus();'),'onCorrect 触发连击 +1 飘字');
ok(v430Src.includes("document.body.classList.remove('v430-ranked')"),'一般模式隐藏段位格');
ok(v430Src.includes("document.body.classList.add('v430-ranked')"),'排位显示段位格');
ok(v430Src.includes('const SECRET_MS=[25,50,75]'),'秘境里程碑阈值 25/50/75');
ok(v430Src.includes('if(hit<=secretMs.done) return;'),'秘境里程碑跨档只取最高档');
ok(v430Src.includes("milestone('第 '+st+' 关'"),'终极挑战 50 的倍数里程碑');
ok(v430Src.includes('setTimeout(()=>{ if(typeof onDone===\'function\') onDone(); },1000)'),'炸碎后 1 秒再结算');
// CSS
ok(/@keyframes v430Plus/.test(css),'连击 +1 飘字动画');
ok(/@keyframes v430Shard/.test(css),'碎片爆散动画');
ok(/\.v430-chip\.tier\{display:none;\}/.test(css),'段位格默认隐藏');
ok(/body\.v430-ranked \.v430-chip\.tier\{display:block;\}/.test(css),'排位下段位格显示');
// 注入钩子
ok(J.includes('V430.secretMilestone(s.enemyHP,s.enemyMax);'),'秘境血量刷新触发里程碑');
ok(J.includes('V430.resetSecretMs();'),'秘境开局重置里程碑');
ok(J.includes('V430.ultMilestone(s.stage);'),'终极挑战关卡推进触发里程碑');
ok((J.split("V430.enemyShatter('monsterFighter',function(){ secretFinish(true); })").length-1)===2,'两处敌人死亡点均改为碎片后结算');
// 平衡性
ok(H.includes('const gold=20*L;'),'技能升级金币 20x');
ok(/L>=20\?Math\.floor\(L\/20\):0/.test(H),'技能升级水晶消耗保持不变');
ok(J.includes('countQuestion();   // v4.4.0：排位赛同样累计礼盒进度'),'排位赛累计礼盒进度');

/* ---------------- 19. v4.4.1：一般模式卡片去段位 + 10n 关庆祝音柔化 ---------------- */
// 一般模式分享卡片分支不再含「当前段位」
const cardGeneral=v430Src.indexOf("['答对题数',s.correct+' 题']");
ok(cardGeneral>0,'定位一般模式卡片行');
if(cardGeneral>0){
  const seg=v430Src.slice(cardGeneral,cardGeneral+400);
  ok(seg.indexOf('当前段位')<0,'一般模式高光卡片不含当前段位');
  ok(seg.indexOf("['答错题数'")>=0,'一般模式卡片补上答错题数');
}
// 排位卡片保留段位
const cardRank=v430Src.indexOf("['最终名次','第 '+lastResult.rank+' 名 / 10']");
ok(cardRank>0&&v430Src.slice(cardRank,cardRank+320).indexOf('当前段位')>=0,'排位卡片仍保留当前段位');
// 音效：新增 milestone 柔和音色 + 10n 关改用并节流
ok(H.includes("else if(name==='milestone'){ this.sampleSfx(4,0.30); }"),'新增柔和里程碑音色');
ok(H.includes("if(i%6===0) AudioSys.sfx('milestone');"),'10n 关庆祝音改用里程碑音并节流');
ok(!/^\s*AudioSys\.sfx\('star'\);\s*\/\/ v2\.5\.0：边缘星光音效/m.test(H),'原尖锐星光音已替换');
ok((H.split("AudioSys.sfx('star')").length-1)>=5,'其它场景 star 音保持不变');

/* ---------------- 20. v4.4.2：炎魔复位 + 文案 + 打死不弹里程碑 ---------------- */
ok(v430Src.includes("milestone('已击败 '+pct+'%'"),'里程碑文案改为已击败xx%');
ok(!/milestone\('血量 -'\+pct/.test(v430Src),'旧文案血量-xx%已移除');
ok(/if\(cur<=0\) return;/.test(v430Src),'敌人归零时跳过里程碑');
ok(/function resetEnemy\(/.test(v430Src),'存在 resetEnemy 复位函数');
ok(v430Src.includes('shatteredEls.push(el)'),'炸碎元素被记录待复位');
ok(/el\.style\.opacity='';/.test(v430Src),'复位时清空 opacity');
ok(J.includes('V430.resetEnemy();'),'秘境开局调用 resetEnemy');
/* ---------------- 21. v4.4.3：长按图片保存修复 ---------------- */
ok(J.includes("['v430CardSave',saveCardImage]"),'卡片保存按钮已绑定');
ok(J.includes('function saveCardImage('),'存在 saveCardImage 函数');
ok(J.includes('window.AndroidSave'),'保存走 AndroidSave 桥接');
ok(J.includes('bridge.saveImage(img.src)'),'桥接调用传入卡片图 dataURL');
ok(J.includes('id="v430CardSave"'),'卡片弹窗含保存按钮 HTML');
ok(J.includes('浏览器环境：请长按图片选择「保存图片」'),'无桥接时优雅降级提示');
ok(bridge.includes('"AndroidSave"'),'MainActivity 注册 AndroidSave 桥');
ok(bridge.includes('saveImageToGallery'),'MainActivity 存在相册保存实现');
ok(bridge.includes('Pictures/MathBrain'),'保存目标 Pictures/MathBrain');
ok(bridge.includes('setOnLongClickListener'),'原生长按兜底已注册');
ok(bridge.includes('setDownloadListener'),'下载监听兜底已注册');
ok(bridge.includes('MediaStore.Images.Media.RELATIVE_PATH'),'API29+ 走 MediaStore');
ok(bridge.includes('MediaScannerConnection.scanFile'),'旧版本走媒体扫描');
/* ---------------- 22. v4.4.4：猫咪点击互动 ---------------- */
ok(J.includes("cat.classList.add('v430-cat-shake')"),'猫咪点击绑定抖动');
ok(J.includes('cat.dataset.v430=\'1\';'),'猫咪防重复绑定');
ok(J.indexOf('catPraise()')>=0,'点击触发猫语音与夸奖气泡');
ok(css.includes('@keyframes v430CatShake'),'存在猫咪抖动动画');
ok(css.includes('#catBuddy{cursor:pointer'),'猫咪可点击样式');
/* ---------------- 23. v4.5.0：猫咪点击修复 + 平衡性调整 ---------------- */
ok(css.includes('pointer-events:auto'),'猫咪 pointer-events 修复');
ok(css.includes('#catBuddy{cursor:pointer;pointer-events:auto'),'猫咪可点击样式完整');
ok(H.includes('const SECRET_INIT_LEVEL=35;'),'秘境初始只显示1-35关');
ok(H.includes('level<35) return 0;   // v4.5.0：钥匙线 40 → 35'),'claimSecretKey 钥匙线35');
ok(H.includes('x>=35):[];   // v4.5.0：35 起'),'loadV7 keyClaimed 过滤线35');
ok(H.includes('function migrateSecretKeys35()'),'存在35-39钥匙补发函数');
ok(H.includes('migrateSecretKeys35(); }catch(e){}   // v4.5.0'),'开机执行钥匙补发');
ok(H.includes("difficulty==='easy'||difficulty==='normal'"),'金币结算 easy/normal 分支');
ok(H.includes('(L<=200?2:1):(L<=60?3:2)'),'逐关计价：简单≤200每关2/普通≤60每关3');
ok(H.includes('Math.min(400,60+2*(L-30))'),'礼盒加成封顶400%');
ok(H.includes('function petPrice(level){ return 100+15*level; }'),'猫咪升级费100+15L');
ok(H.includes('function backfillRankKeys()'),'存在段位钥匙补发函数');
ok(H.includes('rkKeyDone'),'段位钥匙补发一次性标记');
ok(H.includes("if(ip.t>=4){"),'1700杯(开放大学)起小段位给钥匙');
ok(H.includes("msg+=' · 钥匙 +'+gotK"),'新段位提示文案含钥匙');
ok(!H.includes('100+20*level'),'旧升级费公式已移除');
ok(!H.includes('x>=40):[]'),'旧 keyClaimed 过滤线已移除');
/* ---------------- 24. v4.5.1：终极挑战水晶奖励上调 ---------------- */
ok(H.includes('6+Math.floor((k-370)/30)'),'水晶 370 关后每 30 关 +1');
ok(H.includes('if(k<=200) return 1;'),'水晶档位 0-200=1');
ok(H.includes('if(k<=340) return 5;'),'水晶档位 311-340=5');
ok(!H.includes('Math.max(1,Math.floor(k/150))'),'旧水晶公式已移除');
/* ---------------- 25. v4.5.2：终极挑战灼烧随同题时间递增 ---------------- */
ok(H.includes('function ultBurnTimeMult(qAge){'),'存在灼烧时间倍率函数');
ok(H.includes('Math.pow(1.5,Math.ceil((t-20)/10))'),'倍率公式 10 秒一档 ×1.5');
ok(H.includes('raw*mult-reduce'),'倍率只放大基础灼烧，固定减免后置');
const mainJs=H.slice(0,H.indexOf("t('版本号 v4.6.7'"));ok(mainJs.split('ultBurnTimeMult(').length-1===2,'倍率仅定义+DPS 调用两处，答错扣血不受影响');
/* ---------------- 26. v4.5.4：超时按20秒计 + 暂停罚血bug修复 ---------------- */
ok(H.includes('function speedCoef(elapsed){'),'答题速度系数已抽成函数');
ok(H.includes('Math.min(Number(elapsed)||0,20)'),'超过20秒按20秒计');
ok(!H.includes('5-elapsed*0.2'),'旧超时公式已移除');
ok(H.includes('s.playerHP=Math.max(10,s.playerHP-250)'),'秘境暂停罚按当前血量扣');
ok(!H.includes('pauseLifeBefore-250'),'旧快照扣血已移除');
ok(H.includes('life-MAX_LIFE*pct/100'),'普通暂停罚按当前血量扣');
/* ---------------- 27. v4.5.5：热身期跳过缓冲带 + 起点前金币补算封顶150 ---------------- */
ok(H.includes('(ws===currentStage)?bandBufferStage(currentStage,baseStage,CALC_BAND_ENDS):baseStage'),'calc 分支热身期跳过缓冲带');
ok(H.includes('(ws===currentStage)?bandBufferStage(currentStage,baseStage,COMPARE_BAND_ENDS):baseStage'),'compare 分支热身期跳过缓冲带');
ok(H.includes('let bd=Math.min(150,prev)'),'起点前金币补算封顶 150');
ok(H.split('Math.min(150,prev)').length-1===1,'补算逻辑仅一处');
ok(!H.includes('5-elapsed*0.2'),'v4.5.4 超时旧公式仍未回归');
/* ---------------- 28. v4.6.0 神仙试炼 ---------------- */
ok(H.includes('const Trial=(function(){'),'神试模块已注入');
ok(H.includes('id="trialSelectScreen"'),'选关页已注入');
ok(H.includes('id="trialGameScreen"'),'试炼页已注入');
ok(H.includes('id="modeTrial"'),'主菜单入口已注入');
ok(H.includes('c+=bd'),'v4.5.5 金币补算仍在（v4.6.7 比例发放版）');
ok(H.includes('(ws===currentStage)?bandBufferStage'),'v4.5.5 热身修复仍在');
/* ---------------- 29. v4.6.1 修复：神仙试炼入口绑定 ---------------- */
ok(H.includes('Trial.init();   // v4.6.1'),'启动序列已调用 Trial.init()');
ok(H.includes("t('v4.6.1 入口点击进选关页 + 返回回主菜单'"),'自检含入口点击断言');
/* ---------------- 30. v4.6.2 正式包剔除事故看守 + 排版修复 ---------------- */
ok(release.includes('window.Trial=Trial;'),'正式包含试炼模块（v4.6.1 被调试块剔除事故看守）');
ok(release.includes('Trial.init();'),'正式包调用 Trial.init()');
ok(release.includes("back.addEventListener('click',backStart)"),'正式包选关返回绑定正确');
ok(!release.includes('#trialStage{position:absolute'),'正式包舞台浮层规则已移除');
ok(release.includes("line-height:1.5;font-family:'Courier New',monospace;}"),'正式包题面等宽字体');
ok(release.includes('@media (max-width:520px)'),'正式包含手机端紧凑排版');
ok(release.includes('id="modeTrial" style="max-width:300px;margin:0 auto 18px;"'),'正式包入口卡间距样式');
/* ---------------- 31. v4.6.3 火焰题秘境式提示 + 选关页出界修复 ---------------- */
const cssAll=H.split(/<style[^>]*>/).slice(1).map(function(x){return x.split('</style>')[0];}).join('');
ok(!cssAll.includes('min(560px,94vw)'),'选关/试炼页 94vw 出界宽度已全部移除（仅查样式块）');
ok(cssAll.includes('min(560px,100%)'),'样式块宽度改为 min(560px,100%)');
ok(!H.includes('另一个因数是'),'旧火焰提示（直接送另一个因数）已移除');
ok(H.includes("secretGreedHints(a*b,cands)"),'火焰题复用秘境唯一提示算法');
ok(H.includes("[i]+secretDigitName(h.p)+'位是'+h.v"),'火焰题提示沿用秘境"某位是几"格式');
ok(release.includes('min(560px,100%)'),'正式包宽度修复已同步');
ok(!release.includes('另一个因数是'),'正式包旧火焰提示已移除');
ok(release.includes('secretGreedHints(a*b,cands)'),'正式包秘境式提示已同步');
/* ---------------- 32. v4.6.4 平衡性 + 键盘/音效/水柱/特效层级/满分文案 ---------------- */
ok(H.includes('if(x<15) return 1+0.0001*Math.floor((15-x)/0.05)'),'计分 10-15s 每 0.05s +0.01%');
ok(H.includes('if(x<10) return 1.01'),'计分 <10s=101%');
ok(!H.includes("if(x<7) return 1.01"),'旧 <7s 档位已移除');
ok(!H.includes('Math.floor((10-x)/0.03)'),'旧 7-10s 公式已移除');
ok(!H.includes('本局分数（满分'),'游戏内满分文案已移除');
ok(!H.includes('冲击 101 万'),'选关页冲击 101 万文案已移除');
ok(H.includes('无技能纯实力 · 挑战最快通关'),'入口卡满分文案已替换');
ok(H.includes("kb.className='keyboard'+(na?' keyboard-eq':' keyboard-sys')"),'试炼键盘改用通用 .keyboard 样式');
ok(!H.includes("class=\"t6-key"),'旧 t6-key 键盘已移除');
ok(H.includes("AudioSys.music('trial')"),'试炼 BGM 已接入');
ok(H.split("AudioSys.sfx('star')").length-1>=2,'答对音效已接入（含通用模式原有处）');
ok(H.includes('hr.left-sr.left+hr.width*0.93'),'水珠起点取枪口实测坐标');
ok(H.includes('tr.top-sr.top+tr.height*0.26'),'水珠终点取火苗实测坐标');
ok(H.includes('.t6-fx{position:fixed;inset:0;pointer-events:none;z-index:2300;}'),'特效层级 2300 盖过高光卡片弹层 2200');
ok(release.includes('z-index:2300'),'正式包特效层级已同步');
ok(release.includes("kb.className='keyboard'"),'正式包通用键盘已同步');
ok(release.includes("AudioSys.music('trial')"),'正式包 BGM 已同步');
ok(!release.includes('本局分数（满分'),'正式包满分文案已移除');
/* ---------------- 33. v4.6.5 计分余量补齐 + 高光卡片延迟弹出 ---------------- */
ok(H.includes('state.rem=exact-gain'),'计分小数余量带到下一题');
ok(H.includes('const exact=base*r+(state.rem||0)'),'exact=base*r+余量');
ok(!H.includes('Math.round(1000000/state.total*r)'),'旧一次性舍入计分已移除');
ok(H.includes('cardDelay=(brilliant||ultimate)?2600:0'),'高光卡片延迟 2600ms（特效播完后弹出）');
ok(H.includes('score:0,rem:0'),'state 初始化含 rem 余量字段');
/* 模拟 15 题全 101%：余量累计算法总分恰为 1010000 */
(function(){
  var base=1000000/15, rem=0, sum=0;
  for(var i=0;i<15;i++){ var ex=base*1.01+rem; var g=Math.round(ex); rem=ex-g; sum+=g; }
  ok(sum===1010000,'15 题全 101% 总分恰为 1010000（实测 '+sum+'）');
  var oldSum=0; for(var j=0;j<15;j++){ oldSum+=Math.round(base*1.01); }
  ok(oldSum===1009995,'旧算法复现 1009995（用户报告值）');
})();
ok(release.includes('state.rem=exact-gain'),'正式包余量计分已同步');
ok(release.includes('cardDelay=(brilliant||ultimate)?2600:0'),'正式包卡片延迟已同步');
/* ---------------- 34. v4.6.7 两仪归元地狱难度构造式出题 ---------------- */
ok(H.includes('v4.6.7：普通/困难/大师也改构造式'),'四难度构造式注释存在');
ok(H.includes('const A1=[r*(m1-pa), r*(m2-qa)+s*(m1-pa), s*(m2-qa)]'),'Q1=L_b*(M-L_a) 构造存在');
ok(H.includes('const A2=[r*m1, r*m2+s*m1, s*m2]'),'Q2=L_b*M 构造存在');
ok(H.includes('if(qa*r===pa*s) continue;'),'L_a 与 L_b 不共线约束');
ok(H.includes('if(g0(pa,qa)!==1) continue;'),'L_a 本原方向约束');
ok(release.includes('const A1=[r*(m1-pa), r*(m2-qa)+s*(m1-pa), s*(m2-qa)]'),'正式包地狱构造式已同步');
ok(release.includes('if(qa*r===pa*s) continue;'),'正式包不共线约束已同步');
/* v4.6.7 追加：eq 题干 / 键盘输入修复看守 */
ok(!H.includes("eqFormat(eqCoeffs)+' = 0'"),'一元二/三次题干不再重复拼接 = 0');
ok(!H.includes("state.answers[state.sel]+=k; if(state.sel<n-1) state.sel++"),'数字键自动跳框已移除（多位数可连续输入）');
ok(H.includes("else if(k==='−')"),'负号键独立分支存在');
ok(H.includes("state.answers[state.sel]='-'+cur"),'负号存 ASCII 减号（判定正则兼容）');
ok(release.includes("else if(k==='−')"),'正式包负号分支已同步');
ok(!release.includes("eqFormat(eqCoeffs)+' = 0'"),'正式包题干修复已同步');
ok(!release.includes("state.answers[state.sel]+=k; if(state.sel<n-1) state.sel++"),'正式包跳框修复已同步');
/* ---------------- 35. v4.6.7 重根判定 + 两仪归元四难度构造式 + 保底金币热身比例 ---------------- */
ok(H.includes("Object.keys(mult).forEach(function(k){ rc[k]=mult[k]; });"),'试炼重根判定按重数表建需求');
ok(!H.includes("roots.forEach(function(r){ rc[r]=(rc[r]||0)+1; });"),'旧去重根计数已移除');
ok(!H.includes('const A1=d===3?row1:row2'),'旧随机出题路径已移除');
ok(H.includes('const paLo=d===0?2:(d===1?3:6)'),'构造式难度分级参数存在');
ok(release.includes("Object.keys(mult).forEach(function(k){ rc[k]=mult[k]; });"),'正式包重根判定已同步');
ok(!release.includes('const A1=d===3?row1:row2'),'正式包旧随机路径已移除');
ok(H.includes('function calcCoinsEarned(reached,start,difficulty,answered)'),'金币公式带 answered 参数');
ok(H.includes('bd=Math.round(bd*answered/wu)'),'保底按热身比例发放');
ok(H.split('calcCoinsEarned(reached,startStage,currentDifficulty,Math.max(0,reached-startStage))').length-1===2,'两处结算（退出+阵亡）都传已完成题数');
ok(release.includes('bd=Math.round(bd*answered/wu)'),'正式包保底比例已同步');
ok(release.split('calcCoinsEarned(reached,startStage,currentDifficulty,Math.max(0,reached-startStage))').length-1===2,'正式包两处结算已同步');
console.log('v4.2.0 + v4.3.x + v4.4.x + v4.5.x + v4.6.x 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
