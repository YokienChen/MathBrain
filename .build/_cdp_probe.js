/* 极简 CDP 驱动：启动无头 Chrome，等页面里某个表达式出现结果后打印并退出（无需 puppeteer） */
const {spawn}=require('child_process');
const http=require('http');

function getJSON(port,path){
  return new Promise((res,rej)=>{
    const req=http.get({host:'127.0.0.1',port,path},r=>{
      let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d));}catch(e){rej(e);}});
    });
    req.on('error',rej);
  });
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function main(){
  const url=process.argv[2];
  const expr=process.argv[3];
  const timeout=Number(process.argv[4]||20000);
  const port=9300+Math.floor(Math.random()*400);
  const prof='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/.build/_cdpprof_'+port;
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-sandbox','--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port='+port,'--user-data-dir='+prof,
    '--window-size=520,900',url
  ],{stdio:'ignore'});
  let target=null;
  const t0=Date.now();
  while(Date.now()-t0<timeout){
    try{
      const list=await getJSON(port,'/json/list');
      target=list.find(t=>t.type==='page'&&t.webSocketDebuggerUrl);
      if(target) break;
    }catch(e){}
    await sleep(200);
  }
  if(!target){ console.log('ERR no target'); chrome.kill(); process.exit(1); }
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  let id=0; const pending=new Map();
  const send=(method,params)=>new Promise((res,rej)=>{
    const mid=++id; pending.set(mid,{res,rej});
    ws.send(JSON.stringify({id:mid,method,params:params||{}}));
  });
  ws.onmessage=(ev)=>{
    const m=JSON.parse(ev.data);
    if(m.id&&pending.has(m.id)){ const p=pending.get(m.id); pending.delete(m.id); m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result); }
  };
  await new Promise(r=>ws.onopen=r);
  let out=null;
  const t1=Date.now();
  while(Date.now()-t1<timeout){
    const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
    const v=r&&r.result&&r.result.value;
    if(v){ out=v; break; }
    await sleep(300);
  }
  console.log(out?('RESULT '+out):'ERR timeout');
  try{ ws.close(); }catch(e){}
  chrome.kill();
  await sleep(200);
  process.exit(out?0:1);
}
main().catch(e=>{console.log('ERR '+e.message);process.exit(1);});
