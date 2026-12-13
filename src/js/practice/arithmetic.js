/* ================= 心算模式：数值规则 ================= */

// 加减法：关卡 -> 加数/被减数上限（答案不受限）
function getAddLimit(stage){
  if(stage<=5)  return 10;
  if(stage<=10) return 20;
  if(stage<=20) return 50;
  if(stage<=30) return 100;
  if(stage<=40) return 300;
  return 1000; // 41~50
}

// 乘法因数范围表（51关起）
const MUL_RANGES = [
  {from:51, to:60,  min:10,  max:20},
  {from:61, to:70,  min:10,  max:30},
  {from:71, to:80,  min:20,  max:50},
  {from:81, to:90,  min:30,  max:70},
  {from:91, to:100, min:40,  max:100},
  {from:101,to:110, min:100, max:200},
  {from:111,to:120, min:100, max:300},
  {from:121,to:130, min:200, max:500},
  {from:131,to:140, min:300, max:700},
  {from:141,to:150, min:400, max:1000}
];
// 151关起：每 50 关整体膨胀 10 倍（基准 400~1000），无上限
function getMulRange(stage){
  for(const r of MUL_RANGES){
    if(stage>=r.from && stage<=r.to) return {min:r.min,max:r.max};
  }
  const block = Math.floor((stage-151)/50)+1;      // 151~200 => 1
  const f = Math.pow(10,block);
  return {min:400*f, max:1000*f};
}

// 乘法因数：个位不为 0；个位为 5 的概率降为原来的 30%（减少70%）
function getMulFactor(min,max){
  const digits=[1,2,3,4,5,6,7,8,9];
  const weights=[1,1,1,1,0.3,1,1,1,1];
  const total=8.3;
  let r=Math.random()*total, d=9;
  for(let i=0;i<digits.length;i++){
    if(r<weights[i]){d=digits[i];break;}
    r-=weights[i];
  }
  let first = min + ((d - (min%10) + 10)%10);
  if(first>max) first-=10;
  if(first<min || first>max){
    let n,guard=0;
    do{
      n=getRandomInt(min,max);guard++;
    }while((n%10===0 || (n%10===5 && Math.random()<0.7)) && guard<1000);
    return n;
  }
  const count=Math.floor((max-first)/10)+1;
  return first + 10*getRandomInt(0,count-1);
}

/* ================= 分数 -> 百分位（心算 / 比大小） ================= */
const PERCENTILE_TABLE=[
  {score:0,       pct:0},
  {score:1360,    pct:20},
  {score:5720,    pct:30},
  {score:27440,   pct:40},
  {score:73160,   pct:45},
  {score:150880,  pct:48},
  {score:268600,  pct:49},
  {score:282880,  pct:50},
  {score:434320,  pct:65},
  {score:656040,  pct:85},
  {score:941760,  pct:95},
  {score:1300680, pct:98.8},
  {score:1737200, pct:99.7},
  {score:2883040, pct:99.88},
  {score:5404800, pct:99.95},
  {score:10000000,pct:99.99}
];
// v1.1.0：比大小结算也显示“超过多少%玩家”；其分段函数每个分数临界点都是心算的 2.3 倍
const COMPARE_PERCENTILE_TABLE=PERCENTILE_TABLE.map(x=>({score:Math.round(x.score*2.3),pct:x.pct}));
function percentileFromTable(userScore,t){
  if(userScore<=t[0].score) return 0;
  for(let i=1;i<t.length;i++){
    if(userScore<=t[i].score){
      const lo=t[i-1],hi=t[i];
      return lo.pct+(hi.pct-lo.pct)*(userScore-lo.score)/(hi.score-lo.score);
    }
  }
  return 99.99;
}
function calculatePercentile(userScore,mode){
  return percentileFromTable(userScore,mode==='compare'?COMPARE_PERCENTILE_TABLE:PERCENTILE_TABLE);
}

