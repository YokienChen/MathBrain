/* ================= DOM ================= */
const startScreen=document.getElementById('startScreen');
const gameScreen=document.getElementById('gameScreen');
const resultScreen=document.getElementById('resultScreen');
const modeCalc=document.getElementById('modeCalc');
const modeCompare=document.getElementById('modeCompare');
const modeEq=document.getElementById('modeEq');   // v2.3.0 解方程
const modeSys=document.getElementById('modeSys'); // v2.4.0 方程组
const quitBtn=document.getElementById('quitBtn');
const pauseBtn=document.getElementById('pauseBtn');
const pausePanel=document.getElementById('pausePanel');
const problemContainer=document.getElementById('problemContainer');
const resumeBtn=document.getElementById('resumeBtn');
const restartBtn=document.getElementById('restartBtn');
const backMenuBtn=document.getElementById('backMenuBtn');
const stageNum=document.getElementById('stageNum');
const lifeValue=document.getElementById('lifeValue');
const scoreValue=document.getElementById('scoreValue');
const problemText=document.getElementById('problemText');
const inputDisplay=document.getElementById('inputDisplay');
const timerText=document.getElementById('timerText');
const difficultyText=document.getElementById('difficultyText');
const lifeFill=document.getElementById('lifeFill');
const finalStage=document.getElementById('finalStage');
const finalScore=document.getElementById('finalScore');
const keyboard=document.getElementById('keyboard');
const starOverlay=document.getElementById('starOverlay');
const milestoneToast=document.getElementById('milestoneToast');

/* ================= v7.0 DOM 引用与渲染 ================= */
const coinValue=document.getElementById('coinValue');
const catBubble=document.getElementById('catBubble');
const PAUSE_NOTE='做完这题后再休息吧~';   // v2.2.7：点击暂停后的提示
const PRAISE_LINES=[
  '太棒啦！这题都难不住你～','好厉害，继续保持这个节奏！','你的大脑在发光诶 ✨',
  '干净利落，堪比数学家！','又对一题，猫咪为你鼓掌～','这速度，绝了！',
  '聪明如你，答案手到擒来！','连胜的感觉是不是超爽？','你又在进步了，真为你骄傲！',
  '完美！这就是最强大脑的实力！'
];
const FOCUS_LINES=[
  '哎呀，认真一点哦～','别急，看清楚再答。','失误啦，集中注意力！',
  '深呼吸，下一题稳住。','猫咪在看着你呢，仔细点～','粗心了，再专注一些！',
  '这题不难，再想想？','别慌，慢慢来就好。','打起精神，你可以的！','专心一点，答案就在眼前。'
];
function renderCoins(){
  if(!coinValue) return;
  try{
    const v7=loadV7();
    coinValue.textContent=v7.coins;
    const kv=document.getElementById('keyValue');
    if(kv) kv.textContent=v7.keys;
    const cv=document.getElementById('crystalValue');
    if(cv) cv.textContent=v7.crystals||0;
  }catch(e){ coinValue.textContent='0'; }
}
let catBubbleTimer=null;
function showCatBubble(text,cls){
  if(!catBubble) return;
  catBubble.textContent=text;
  catBubble.className='cat-bubble show'+(cls?' '+cls:'');
  clearTimeout(catBubbleTimer);
  AudioSys.voice('cat');                        // v2.5.0：猫咪说话语音
  catBubbleTimer=setTimeout(()=>catBubble.classList.remove('show'),2200);
}
function catPraise(){ showCatBubble(PRAISE_LINES[Math.floor(Math.random()*PRAISE_LINES.length)]); }
function catFocus(){ showCatBubble(FOCUS_LINES[Math.floor(Math.random()*FOCUS_LINES.length)]); }
/* v2.2.7：秘境/挑战的提示气泡从所点按钮冒出 */
let opTipTimer=null;
function showOpTip(btn,text){
  if(!btn) return;
  let tip=document.getElementById('opTip');
  if(!tip){ tip=document.createElement('div'); tip.id='opTip'; tip.className='op-tip'; document.body.appendChild(tip); }
  tip.textContent=text;
  tip.style.visibility='hidden';
  tip.classList.remove('below');
  tip.classList.add('show');
  const r=btn.getBoundingClientRect();
  const vw=document.documentElement.clientWidth||window.innerWidth;
  const bw=tip.offsetWidth, bh=tip.offsetHeight;
  let left=r.left+r.width/2-bw/2;
  left=Math.max(8,Math.min(Math.max(8,vw-bw-8),left));
  let top=r.top-bh-10;
  if(top<4){ top=r.bottom+10; tip.classList.add('below'); }
  tip.style.left=left+'px';
  tip.style.top=top+'px';
  tip.style.setProperty('--tip-x',Math.max(12,Math.min(bw-12,r.left+r.width/2-left))+'px');
  tip.style.visibility='';
  clearTimeout(opTipTimer);
  opTipTimer=setTimeout(()=>tip.classList.remove('show'),2200);
}

/* ================= 开始页装饰 ================= */
function initStartDecor(){
  const bg=document.getElementById('startDecor');
  if(!bg) return;
  bg.innerHTML='';
  const symbols=['+','−','×','÷','^','π','e','<','>','=','7','3','9','5','%'];
  for(let i=0;i<28;i++){
    const s=document.createElement('span');
    s.className='float-symbol';
    s.textContent=symbols[Math.floor(Math.random()*symbols.length)];
    s.style.left=(Math.random()*100)+'%';
    s.style.top=(Math.random()*100)+'%';
    s.style.fontSize=(14+Math.random()*26)+'px';
    s.style.animationDuration=(8+Math.random()*10)+'s';
    s.style.animationDelay=(-Math.random()*12)+'s';
    bg.appendChild(s);
  }
}

