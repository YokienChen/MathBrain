/* v4.0.0 / v4.0.1 / v4.0.7 排位战专项验证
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
ok(html.includes('<!-- MathBrain v4.0.7 -->'),'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='4.0.7';"),'GAME_VERSION');
ok(H.includes("t('版本号 v4.0.7',GAME_VERSION==='4.0.7');"),'自检版本断言');
ok(H.includes('>v4.0.7</span>'),'调试台标题版本');
ok(/versionCode\s+78/.test(gradle),'Gradle versionCode 78');
ok(/versionName\s+"4\.0\.7"/.test(gradle),'Gradle versionName 4.0.7');
ok(bridge.includes('return "4.0.7";'),'MainActivity 版本');
ok(mcp.includes("version: '4.0.7'"),'MCP 版本');
ok(release.includes("const GAME_VERSION='4.0.7';"),'正式资源已同步');
ok(debug.includes("const GAME_VERSION='4.0.7';"),'调试资源已同步');
ok(release.includes('v4.0.7 排位战模式'),'正式资源含排位战模块');
ok(!/dbgModal/.test(release),'正式资源已剔除调试台');

/* ---------------- 2. 取出模块并运行 ---------------- */
const modStart=H.indexOf('/* ==========================================================================\n   v4.0.7 排位战模式');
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

/* v4.0.7 段位分组：幼儿园三段拆开 */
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
ok(modSrc.includes('博士及以下统一 0.06'),'v4.0.7 k 规则已写入模块');
ok(modSrc.includes('AudioSys.sampleSfx(6,0.17)'),'快出局报警声减弱一半（0.17）');
ok(!modSrc.includes('AudioSys.sampleSfx(6,0.34)'),'旧报警声 0.34 已移除');

/* ---------------- 5. 各段题目范围 ---------------- */
function numsOf(s){ return (s.match(/\d+/g)||[]).map(Number); }
function cmpSides(q){
  return q.html.split(' ? ').map(side=>{
    const t=side.trim().replace(/<sup>(\d+)<\/sup>/g,'^$1');
    let m=t.match(/^(\d+)\^(\d+)$/);
    if(m) return Math.pow(+m[1],+m[2]);
    m=t.match(/^(\d+) × (\d+)$/);
    return m?+m[1]*+m[2]:NaN;
  });
}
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
/* v4.0.7 小班 / 中班：20 以内；大班：40 以内 */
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
/* 1-3 年级：两到三位数加减 / 1×1、1×2 / 不带次方、不带两位数×两位数的比大小 */
bandTest(400,150,q=>{
  if(q.kind==='num'){
    if(q.html.includes('×')){
      const n=numsOf(q.html);
      if(n.some(x=>x>99)) return '乘法因数过大';
      if(n[0]>9&&n[1]>9) return '出现两位×两位';
      return +q.ans[0]===n[0]*n[1]||'乘法答案错';
    }
    const m=q.html.match(/^(\d+) ([+−]) (\d+)$/);
    if(!m) return '加减格式';
    const a=+m[1],b=+m[3];
    if(a<11&&b<11) return '一位数加减不该出现';
    return +q.ans[0]===(m[2]==='+'?a+b:a-b)||'加减答案错';
  }
  if(q.kind==='cmp'){
    if(/<sup>/.test(q.html)) return '出现次方';
    const sides=q.html.split(' ? ');
    if(sides.length!==2) return '比大小格式';
    const v=sides.map(side=>{
      const t=side.trim();
      if(t.includes('×')){
        const n=numsOf(t);
        if(n[0]>9&&n[1]>9) return 'NaN';
        return n[0]*n[1];
      }
      const m=t.match(/^(\d+) ([+−]) (\d+)$/);
      return m?(m[2]==='+'?+m[1]+ +m[3]:+m[1]- +m[3]):NaN;
    });
    if(isNaN(v[0])||isNaN(v[1])) return '出现两位×两位的比大小';
    const ans=v[0]>v[1]?'>':(v[0]<v[1]?'<':'=');
    return q.ans[0]===ans||'比大小答案错';
  }
  return 'kind='+q.kind;
},'1-3 年级题型与答案');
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
/* 初一：无加减、有简单二元一次、比大小在 500~4000 */
bandTest(1600,180,q=>{
  if(q.kind==='num'){
    const t=q.html.replace(/<[^>]+>/g,'');
    if(/[+−]/.test(t)) return '出现加减法';
    if(t.includes('x')) return '出现方程';
    if(/^\d × \d$/.test(t)) return '出现一位数×一位数';
    return true;
  }
  if(q.kind==='cmp'){
    const sides=q.html.split(' ? ');
    const vals=sides.map(side=>{
      const t=side.trim();
      const m=t.match(/^(\d+) × (\d+)$/);
      return m?+m[1]*+m[2]:NaN;
    });
    if(vals.some(v=>isNaN(v)||v<500||v>4000)) return '比大小越界 '+q.html;
    const ans=vals[0]>vals[1]?'>':(vals[0]<vals[1]?'<':'=');
    return q.ans[0]===ans||'比大小答案错';
  }
  if(q.kind==='sys') return true;
  return 'kind='+q.kind;
},'初一：乘法、比大小 500~4000 与简单二元一次');
/* 初三：比大小 5000~80000 */
bandTest(2200,180,q=>{
  if(q.kind!=='cmp') return true;
  const sides=q.html.split(' ? ');
  const vals=sides.map(side=>{
    const t=side.trim().replace(/<sup>(\d+)<\/sup>/g,'^$1');
    const p=t.match(/^(\d+)\^(\d+)$/);
    if(p) return Math.pow(+p[1],+p[2]);
    const m=t.match(/^(\d+) × (\d+)$/);
    return m?+m[1]*+m[2]:NaN;
  });
  if(vals.some(v=>isNaN(v)||v<5000||v>80000)) return '比大小越出 5000~80000';
  const ans=vals[0]>vals[1]?'>':(vals[0]<vals[1]?'<':'=');
  return q.ans[0]===ans||'答案错';
},'初三：比大小 5000~80000');
/* 高中：三位×三位因数 ≤199；不得两因数都 <50；比大小 25000~150000 */
let saw33=false,hwCmp=0;
bandTest(2500,300,q=>{
  if(q.kind==='num'&&q.html.includes('×')){
    const n=numsOf(q.html);
    if(n[0]>99&&n[1]>99){
      saw33=true;
      if(n[0]>199||n[1]>199) return '三位×三位因数超过199';
    }
    if(Math.min(n[0],n[1])<50&&Math.max(n[0],n[1])<50) return '出现两因数都<50的乘法';
  }
  if(q.kind==='cmp'){
    const vals=cmpSides(q);
    if(vals.some(v=>!isFinite(v)||v<25000||v>150000)) return '比大小越出 25000~150000';
    hwCmp++;
  }
  return true;
},'高中：乘法与比大小范围');
ok(saw33,'高中出现三位数×三位数');
ok(hwCmp>40,'高中比大小样本足够（'+hwCmp+' 道）');
/* 大学：只有三位×三位（因数 ≤499）；比大小 25000~150000 */
let sawBigCmp=0;
bandTest(3400,260,q=>{
  if(q.kind==='num'&&q.html.includes('×')){
    const n=numsOf(q.html);
    if(n[0]<100||n[1]<100) return '出现非三位×三位';
    if(n[0]>499||n[1]>499) return '三位×三位因数超过499';
  }
  if(q.kind==='cmp'){
    const vals=cmpSides(q);
    if(vals.some(v=>!isFinite(v)||v<25000||v>150000)) return '比大小越出 25000~150000';
    sawBigCmp++;
  }
  return true;
},'大学：三位×三位与比大小范围');
ok(sawBigCmp>40,'大学比大小样本足够（'+sawBigCmp+' 道）');

/* v4.0.7 比大小比例与等号概率 */
function cmpSideVal(side){
  const t=String(side).trim().replace(/<sup>(\d+)<\/sup>/g,'^$1');
  let m=t.match(/^(\d+)\^(\d+)$/);
  if(m) return Math.pow(+m[1],+m[2]);
  m=t.match(/^(\d+) ([×+−]) (\d+)$/);
  if(m){ const a=+m[1],b=+m[3]; return m[2]==='×'?a*b:(m[2]==='+'?a+b:a-b); }
  return NaN;
}
function cmpBalTest(cups,lo,hi,eqLo,eqHi,label){
  let cmp=0,eq=0,badVal=0,badRatio=0,badEq=0,crossEq=0;
  for(let i=0;i<6000;i++){
    const q=R.genQuestion(cups);
    if(q.kind!=='cmp') continue;
    cmp++;
    const sides=q.html.split(' ? ');
    const v0=cmpSideVal(sides[0]), v1=cmpSideVal(sides[1]);
    if(!isFinite(v0)||!isFinite(v1)){ badVal++; continue; }
    const r=Math.min(v0,v1)/Math.max(v0,v1);
    const ans=v0>v1?'>':(v0<v1?'<':'=');
    if(q.ans[0]!==ans) badEq++;
    if(q.ans[0]==='='){ eq++; if(v0!==v1) crossEq++; }
    else if(r<lo-1e-9||r>hi+1e-9) badRatio++;
  }
  ok(cmp>800,label+'：样本量足够（'+cmp+' 道）');
  ok(badVal===0,label+'：两侧表达式可解析');
  ok(badRatio===0,label+'：非等号题比例均在 '+(lo*100)+'%~'+(hi*100)+'%');
  ok(badEq===0,label+'：答案与两侧大小一致');
  ok(crossEq===0,label+'：等号题两侧数值确实相等');
  const rate=cmp?eq/cmp:0;
  ok(rate>=eqLo&&rate<=eqHi,label+'：等号概率 '+(rate*100).toFixed(1)+'%（期望 '+((eqLo+eqHi)*50).toFixed(0)+'%）');
}
function cmpRangeTest(cups,minV,maxV,label){
  let cmp=0,bad=0,lo=1e18,hi=0,ex='';
  for(let i=0;i<5000;i++){
    const q=R.genQuestion(cups);
    if(q.kind!=='cmp') continue;
    cmp++;
    const sides=q.html.split(' ? ');
    const v0=cmpSideVal(sides[0]), v1=cmpSideVal(sides[1]);
    if(!isFinite(v0)||!isFinite(v1)){ bad++; continue; }
    lo=Math.min(lo,v0,v1); hi=Math.max(hi,v0,v1);
    if(v0<minV||v0>maxV||v1<minV||v1>maxV){ bad++; if(!ex) ex=q.html; }
  }
  ok(cmp>800,label+'：样本量足够（'+cmp+' 道）');
  ok(bad===0,label+'：两侧均在 '+minV+'~'+maxV+'（实测 '+lo+'~'+hi+'）'+(ex?' 例：'+ex:''));
}
cmpBalTest(400,0.90,0.96,0.16,0.24,'1-3 年级比大小');
cmpBalTest(1600,0.90,0.96,0.16,0.24,'初一比大小');
cmpBalTest(2200,0.90,0.96,0.16,0.24,'初三比大小');
cmpBalTest(2500,0.90,0.96,0.16,0.24,'高中比大小');
cmpBalTest(3400,0.94,0.99,0.11,0.19,'大学比大小');
cmpBalTest(8000,0.94,0.99,0.11,0.19,'最强大脑比大小');
cmpRangeTest(1600,500,4000,'初一比大小范围');
cmpRangeTest(1900,2000,20000,'初二比大小范围');
cmpRangeTest(2200,5000,80000,'初三比大小范围');
ok((D.types[6]||[]).join(',')==='mul12,mul22,cmpC1,sys1x','初一题型表含 cmpC1');
ok((D.types[7]||[]).join(',')==='mul22,cmpC2,eq2s,sys2s','初二题型表含 cmpC2');
ok((D.types[8]||[]).join(',')==='mul22w,cmpC3,eq2m,sys2m','初三题型表含 cmpC3');
ok(modSrc.includes('qCmp(500,4000,{fac:[10,70]')&&modSrc.includes('qCmp(2000,20000,{fac:[30,150]')&&modSrc.includes('qCmp(5000,80000,{fac:[50,300]'),'初中三段比大小区间已写入');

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

/* v4.0.7：初一及以上删掉「一位数 × 一位数」 */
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

/* v4.0.7：初一方程组——其中一式只含 x，可直接解出 x；两式代入答案成立 */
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

/* v4.0.7：三位×三位因数上限——高中 <200，大学及以上 <500 */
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


/* v4.0.7：六年级删掉一位数×一位数 */
bandTest(1400,1200,q=>{
  if(q.kind==='num'){
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    const m=t.match(/^(\d+) × (\d+)$/);
    if(m&&+m[1]<10&&+m[2]<10) return '六年级出现一位数×一位数';
  }
  return true;
},'六年级：无一位数×一位数');

/* v4.0.7：初三不出两因数都 <30 的乘法 */
bandTest(2200,1500,q=>{
  if(q.kind==='num'&&q.html.includes('×')){
    const n=numsOf(q.html);
    if(n.length>=2&&Math.min(n[0],n[1])<30&&Math.max(n[0],n[1])<30) return '初三出现两因数都<30';
  }
  return true;
},'初三：无两因数都<30 的乘法');

/* v4.0.7：研究生及以上只有三位×三位 / 一元三次 / 三元一次 / 5w~50w 比大小 */
[[5000,'研究生'],[6500,'院士'],[8000,'最强大脑']].forEach(([c,label])=>{
  let cmpN=0,eq3=0,sys3=0,mulN=0,ex='';
  for(let i=0;i<3000;i++){
    const q=R.genQuestion(c);
    const t=q.html.replace(/<[^>]+>/g,'').trim();
    if(q.kind==='cmp'){
      cmpN++;
      const vals=cmpSides(q);
      if(vals.some(v=>!isFinite(v)||v<50000||v>500000)){ if(!ex) ex='比大小越界 '+t; }
    }else if(q.kind==='eq'){
      if(!ex) ex='出现一元二次 '+t;
    }else if(q.kind==='sys'){
      if(q.ans.length!==3&&!ex) ex='出现非三元一次方程组（'+q.ans.length+' 元）';
      if(q.ans.length===3) sys3++;
    }else if(q.kind==='num'){
      if(/x³/.test(t)){
        eq3++;
        const r=+q.ans[0];
        const m=t.match(/^x³(?: ([+−]) (\d+))? = (-?\d+)$/);
        if(!m){ if(!ex) ex='三次格式 '+t; continue; }
        const b=m[2]?(m[1]==='+'?+m[2]:-+m[2]):0;
        if(r*r*r+b!==+m[3]){ if(!ex) ex='三次答案错 '+t+' ans='+q.ans; }
      }else if(/×/.test(t)){
        mulN++;
        const n=numsOf(t);
        if(n[0]<100||n[1]<100||n[0]>499||n[1]>499) { if(!ex) ex='乘法越界 '+t; }
      }else if(!ex) ex='出现其他题型 '+t;
    }
  }
  ok(!ex,label+'：题型仅有三位×三位 / 三次 / 三元一次 / 比大小'+(ex?('（'+ex+'）'):''));
  ok(cmpN>300&&eq3>100&&sys3>100&&mulN>100,label+'：四类题型分布正常（比大小 '+cmpN+' / 三次 '+eq3+' / 三元 '+sys3+' / 乘法 '+mulN+'）');
});
ok(!(D.types[10]||[]).includes('eq2l')===false,'大学仍保留一元二次 eq2l');
ok((D.types[11]||[]).join(',')==='mul33u,eq3,sys3,cmpTop','研究生及以上题型表为 mul33u/eq3/sys3/cmpTop');
ok(modSrc.includes('qCmp(25000,150000')&&modSrc.includes('qCmp(50000,500000'),'比大小区间 2.5w~15w 与 5w~50w');
ok(typeof D.qEq3==='function','暴露 qEq3 供校验');

/* ---------------- 6. 公式与规则源码断言 ---------------- */
const J=H;ok(J.includes('Math.max(1000,Math.round(2000-(t+4*S.wrong)*80))'),'得分公式 2000-(用时+4错)*80，下限 1000');
ok(J.includes('Math.max(1000,Math.round(2000-sec*80))'),'AI 每题得分同样 1000 保底');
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
console.log('v4.0.7 验证：通过 '+pass+'，失败 '+fail);
if(fail) process.exit(1);
