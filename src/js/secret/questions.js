/* ================================================================
   秘境挑战 · 出题引擎（纯逻辑，不依赖 DOM）
   ================================================================ */
// 敌方血量加成表 [关卡] = 血量加成%；1-5 关 0。血量加成规则不变。
const SECRET_BONUS_TABLE={
  6:10,7:20,8:30,9:40,10:50,
  11:70,12:90,13:110,14:130,15:150,
  16:165,17:182,18:200,19:220,20:242,
  21:266,22:293,23:322,24:354,25:389,
  26:428,27:471,28:518,29:570,30:627,
  31:690,32:759,33:835,34:919,35:1011,
  36:1112,37:1223,38:1345,39:1480,40:1628,41:1791
};
// 伤害加成：1-5关 0；6-30关 = 血量加成的1/10向下取整；31/32/33/34 = 70/80/90/100；35关起每关+20，封顶400
function secretDmgBonus(k){
  if(k<=5) return 0;
  if(k<=30) return Math.floor((SECRET_BONUS_TABLE[k]||0)/10);
  if(k<=34) return [70,80,90,100][k-31];
  return Math.min(400, 100+(k-34)*20);
}
function secretBonuses(k){
  let hp;
  if(k<=5) hp=0;
  else if(k<=41) hp=SECRET_BONUS_TABLE[k]||0;
  else { hp=1791; for(let i=42;i<=k;i++) hp=Math.min(3900,Math.round(hp*1.04)); }
  return {hp:hp,dmg:secretDmgBonus(k)};        // 血量上限 3900%，伤害上限 400%
}
// 第 k 关第 i 题的隐藏分：前20题 k,2k,…,20k；之后每题 +max(1,floor(0.3k))
function secretHiddenScore(k,i){
  const step=Math.max(1,Math.floor(0.3*k));
  return i<=20 ? i*k : 20*k+(i-20)*step;
}
// 隐藏分 → 答案数值上限
function secretAnswerCap(h){
  const bands=[
    [10,10],[25,20],[50,50],[100,100],[150,200],[200,300],[250,500],
    [300,700],[350,1000],[400,1500],[500,2000],[600,2800],[700,4000],
    [800,6000],[900,8000],[1000,10000],[1150,15000],[1300,25000],
    [1500,40000],[1750,65000],[2000,100000],[2250,200000],
    [2500,400000],[2750,800000]
  ];
  for(const b of bands) if(h<=b[0]) return b[1];
  return 800000*Math.pow(2,Math.floor((h-2501)/250));  // 每多 250 翻一倍
}
// 隐藏分 → 可用题型（①~⑦）
function secretAllowedTypes(h){
  if(h<=200) return [1];
  if(h<=500) return [1,2,3];
  if(h<=1000) return [2,3,4,6];
  return [2,3,5,7];
}
function secretDigitAt(n,p){ return Math.floor(Math.round(Math.abs(n))/Math.pow(10,p))%10; }
function secretDigitName(p){ return ['个','十','百','千','万','十万','百万'][p]||('10^'+p); }
function secretReplaceDigit(n,pos,d){
  const pow=Math.pow(10,pos);
  return n-(secretDigitAt(n,pos)*pow)+d*pow;
}
function secretFireNumber(n,pos){
  const pow=Math.pow(10,pos);
  const high=Math.floor(n/(pow*10));
  const low=n%pow;
  // 省略前导零：最高位被遮时直接以🔥开头，避免 0🔥6 这类难看显示
  const head=high>0?String(high):'';
  const tail=pos>0?String(low).padStart(pos,'0'):'';
  return head+'🔥'+tail;
}
// 特殊题：枚举被遮住那一位 0-9 的所有答案，挑 1-4 条"答案某位是几"提示，保证唯一
function secretGreedHints(ans,list){
  const minD=String(Math.min.apply(null,list.map(x=>x.ans))).length;
  const pos=[];
  for(let p=0;p<minD;p++) pos.push(p);
  for(let i=pos.length-1;i>0;i--){ const j=getRandomInt(0,i); const t=pos[i];pos[i]=pos[j];pos[j]=t; }
  let cands=list.slice();
  const chosen=[];
  while(cands.length>1 && chosen.length<4){
    let best=null,bestRemain=Infinity;
    for(const p of pos){
      if(chosen.some(c=>c.p===p)) continue;
      const v=secretDigitAt(ans,p);
      const remain=cands.filter(c=>secretDigitAt(c.ans,p)===v);
      if(remain.length<cands.length && remain.length<bestRemain){ best={p:p,v:v}; bestRemain=remain.length; }
    }
    if(!best) return null;
    chosen.push(best);
    cands=cands.filter(c=>secretDigitAt(c.ans,best.p)===best.v);
  }
  if(cands.length!==1 || cands[0].ans!==ans) return null;
  return chosen.sort((a,b)=>b.p-a.p);
}
function secretFactorPairs(V){
  const out=[];
  for(let i=2;i*i<=V;i++) if(V%i===0) out.push([i,V/i]);
  return out;
}
// 构造一道特殊数题，返回 {text,hints,answer} 或 null
// 隐藏位在 0(个)/1(十)/2(百) 中随机，让🔥不只出现在个位
function secretMakeSpecial(type,floor,cap){
  for(let attempt=0;attempt<900;attempt++){
    const V=getRandomInt(floor,cap);
    let a,b,c,text,calc,target,POS;
    if(type===4){
      if(V<12) continue;
      b=getRandomInt(10,Math.min(999,V-1)); a=V-b;
      if(a<1) continue;
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' + '+secretFireNumber(b,POS);
      calc=d=>a+secretReplaceDigit(b,POS,d);
    }else if(type===5){
      const pairs=secretFactorPairs(V).filter(p=>p.some(x=>x>=10));
      if(!pairs.length) continue;
      const pr=pairs[getRandomInt(0,pairs.length-1)];
      a=pr[0]; b=pr[1];
      if(b<10){ const t=a;a=b;b=t; }
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' × '+secretFireNumber(b,POS);
      calc=d=>a*secretReplaceDigit(b,POS,d);
    }else if(type===6){
      if(V<14) continue;
      c=getRandomInt(10,Math.min(999,V-4));
      const pairs=secretFactorPairs(V-c);
      if(!pairs.length) continue;
      const pr=pairs[getRandomInt(0,pairs.length-1)];
      a=pr[0]; b=pr[1];
      target=c; POS=getRandomInt(0,String(c).length-1);
      text=a+' × '+b+' + '+secretFireNumber(c,POS);
      calc=d=>a*b+secretReplaceDigit(c,POS,d);
    }else{ // type 7
      b=getRandomInt(10,Math.min(999,Math.floor((V-1)/2)));
      if(b<10) continue;
      const aMax=Math.floor((V-1)/b);
      if(aMax<2) continue;
      a=getRandomInt(2,aMax); c=V-a*b;
      if(c<1) continue;
      target=b; POS=getRandomInt(0,String(b).length-1);
      text=a+' × '+secretFireNumber(b,POS)+' + '+c;
      calc=d=>a*secretReplaceDigit(b,POS,d)+c;
    }
    const map={};
    const originalDigit=secretDigitAt(target,POS);
    for(let d=0;d<=9;d++){ const v=calc(d); map[v]=(map[v]||0)+1; }
    const list=Object.keys(map).map(Number);
    if(list.length<2) continue;
    const ans=calc(originalDigit);
    if(ans<floor*0.5||ans>cap*2) continue;
    const hints=secretGreedHints(ans,list.map(x=>({ans:x})));
    if(!hints) continue;
    return {text:text,hints:hints,answer:ans,special:true};
  }
  return null;
}
// 生成一道秘境题。noSpecialCount 为"连续未出特殊数"计数，会被原地更新。
function generateSecretProblem(k,i,noSpecialState){
  const h=secretHiddenScore(k,i);
  const capBase=secretAnswerCap(h);
  const floorBase=Math.max(1,Math.round(capBase*0.3));
  const wantSpecialCheck=h>=501;
  let wantSpecial=false;
  if(wantSpecialCheck){
    wantSpecial=(noSpecialState.v>=2)||Math.random()<0.4;
  }
  let types=secretAllowedTypes(h);
  const specialTypes=types.filter(t=>t===4||t===5||t===6||t===7);
  if(wantSpecial && specialTypes.length) types=specialTypes;
  else wantSpecial=false;
  const type=types[getRandomInt(0,types.length-1)];
  const cap=capBase;
  const floor=Math.max(1,Math.round(cap*0.3));
  let q=null;
  if(wantSpecial){
    // 依次尝试全部可用特殊题型（优先提示更容易唯一的加法/加乘型），
    // 保证「连续两题未出则下一题必出」不会因某一种题型构造失败而落空。
    const order=specialTypes.slice().sort((a,b)=>{
      const rank=x=>(x===4||x===6)?0:1;
      return rank(a)-rank(b);
    });
    for(const st of order){
      // ④⑥ 特殊数位于加数位置，遮任意位后候选仍集中，上限放宽到 0.4；⑤⑦ 维持 0.1
      const ratio=(st===4||st===6)?0.4:0.1;
      const spCap=Math.max(10,Math.round(capBase*ratio));
      const spFloor=Math.max(1,Math.round(spCap*0.3));
      q=secretMakeSpecial(st,spFloor,spCap);
      if(q){ noSpecialState.v=0; return q; }
    }
    // 所有特殊题型均失败：退回普通题，保底计数保留，下一题继续强制
    types=secretAllowedTypes(h);
  }
  if(noSpecialState.v!==undefined && wantSpecialCheck && !wantSpecial) noSpecialState.v++;
  const t2=types[getRandomInt(0,types.length-1)];
  const V=getRandomInt(floor,cap);
  if(t2===1){
    const a=getRandomInt(1,V-1);
    q={text:a+' + '+(V-a),hints:null,answer:V,special:false};
  }else if(t2===2){
    let pairs=secretFactorPairs(V);
    if(!pairs.length){ q={text:'2 × '+Math.round(V/2),hints:null,answer:2*Math.round(V/2),special:false}; }
    else{ const pr=pairs[getRandomInt(0,pairs.length-1)]; q={text:pr[0]+' × '+pr[1],hints:null,answer:V,special:false}; }
  }else{ // t2 === 3
    let a=2,b=2,c=V-4;
    for(let z=0;z<200;z++){
      a=getRandomInt(2,Math.max(2,Math.floor(Math.sqrt(V))+2));
      b=getRandomInt(2,Math.max(2,Math.floor(V/a)));
      c=V-a*b;
      if(c>=1) break;
    }
    if(c<1){ a=2;b=2;c=V-4; }
    q={text:a+' × '+b+' + '+c,hints:null,answer:V,special:false};
  }
  return q;
}
// 关卡分数线：need=全对所需题数；最低分=全对且被动掉血到丝血；满分=每题5秒
/* v3.0.0：带集束炸弹时，一颗炸弹的总伤害 = 500 + 弹片×30，分数线按实际所需炸弹数重算 */
function secretBombDamage(){
  const ids=activeSkillIds('secret');
  if(ids.indexOf('cluster')>=0) return 500+clusterShard(skLv('cluster'))*30;
  return 500;
}
function secretStarLines(k){
  const b=secretBonuses(k);
  const enemyHP=Math.round(1000*(1+b.hp/100));
  const need=Math.ceil(enemyHP/secretBombDamage());
  const mul=1+b.dmg/100;
  const tMin=(1000+250*need-1)/(5*mul*need);
  const minScore=need*1000/(3+tMin);
  const maxScore=need*125;
  return {enemyHP:enemyHP,need:need,minScore:minScore,twoScore:(minScore+maxScore)/2,maxScore:maxScore,bonus:b};
}

document.addEventListener('keydown',(e)=>{
  if(!gameActive||answerLocked) return;
  const k=e.key;
  if(currentMode==='compare'){
    if(k==='<'||k==='='||k==='>'){ e.preventDefault(); currentInput=k; updateInputDisplay(); checkAnswer(); }
  }else if(currentMode==='eq'){
    // v2.3.0 解方程：数字/负号/N(n)/Backspace/Enter
    if(k>='0'&&k<='9') handleEqKey(k);
    else if(k==='-') handleEqKey('−');
    else if(k==='n'||k==='N') handleEqKey('N/A');
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleEqKey('删除');}
    else if(k==='Enter') handleEqKey('提交');
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：数字/负号/Backspace/Enter（无 N/A）
    if(k>='0'&&k<='9') handleSysKey(k);
    else if(k==='-'||k==='−') handleSysKey('−');
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleSysKey('删除');}
    else if(k==='Enter') handleSysKey('提交');
  }else{
    if(k>='0'&&k<='9') handleCalcKey(k);
    else if(k==='Backspace'||k==='Delete'){e.preventDefault();handleCalcKey('删除');}
    else if(k==='Enter') handleCalcKey('提交');
  }
});

