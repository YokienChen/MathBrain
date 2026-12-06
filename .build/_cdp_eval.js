const {spawn}=require('child_process');const http=require('http');const fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function getJSON(port,path){return new Promise((res,rej)=>{const q=http.get({host:'127.0.0.1',port,path},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d));}catch(e){rej(e);}});});q.on('error',rej);});}
(async()=>{
  const [url,exprFile,W,H]=process.argv.slice(2);
  const pre=fs.readFileSync(exprFile,'utf8');
  const port=9700+Math.floor(Math.random()*300);
  const prof='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/.build/_cdpprof_'+port;
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-sandbox','--mute-audio','--remote-debugging-port='+port,'--user-data-dir='+prof,'--window-size=520,900','about:blank'],{stdio:'ignore'});
  let target=null,t0=Date.now();
  while(Date.now()-t0<20000){try{const l=await getJSON(port,'/json/list');target=l.find(t=>t.type==='page');if(target)break;}catch(e){} await sleep(200);}
  if(!target){console.log('ERR');chrome.kill();process.exit(1);}
  const ws=new WebSocket(target.webSocketDebuggerUrl);let id=0;const pend=new Map();
  const send=(m,p)=>new Promise((res,rej)=>{const mid=++id;pend.set(mid,{res,rej});ws.send(JSON.stringify({id:mid,method:m,params:p||{}}));});
  ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}};
  await new Promise(r=>ws.onopen=r);
  await send('Page.enable',{});await send('Runtime.enable',{});
  await send('Emulation.setDeviceMetricsOverride',{width:Number(W||360),height:Number(H||860),deviceScaleFactor:2,mobile:true});
  await send('Page.navigate',{url});await sleep(2200);
  const r=await send('Runtime.evaluate',{expression:pre,returnByValue:true,awaitPromise:true});
  console.log(r&&r.result?JSON.stringify(r.result.value):JSON.stringify(r));
  try{ws.close();}catch(e){} chrome.kill();await sleep(150);process.exit(0);
})();
