/* 真机尺寸截图：preExpr 从文件读取（避免命令行转义） */
const {spawn}=require('child_process');
const http=require('http');
const fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function getJSON(port,path){return new Promise((res,rej)=>{const req=http.get({host:'127.0.0.1',port,path},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d));}catch(e){rej(e);}});});req.on('error',rej);});}
async function main(){
  const [url,outPng,wStr,hStr,exprFile,delayStr]=process.argv.slice(2);
  const W=Number(wStr||360),H=Number(hStr||860),delay=Number(delayStr||1800);
  const preExpr=exprFile?fs.readFileSync(exprFile,'utf8'):'';
  const port=9700+Math.floor(Math.random()*300);
  const prof='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/.build/_cdpprof_'+port;
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-sandbox','--mute-audio','--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port='+port,'--user-data-dir='+prof,'--window-size=520,900','about:blank'
  ],{stdio:'ignore'});
  let target=null,t0=Date.now();
  while(Date.now()-t0<20000){try{const l=await getJSON(port,'/json/list');target=l.find(t=>t.type==='page');if(target)break;}catch(e){} await sleep(200);}
  if(!target){console.log('ERR no target');chrome.kill();process.exit(1);}
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  let id=0;const pending=new Map();
  const send=(m,p)=>new Promise((res,rej)=>{const mid=++id;pending.set(mid,{res,rej});ws.send(JSON.stringify({id:mid,method:m,params:p||{}}));});
  ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}};
  await new Promise(r=>ws.onopen=r);
  await send('Page.enable',{});
  await send('Runtime.enable',{});
  await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:2,mobile:true});
  await send('Page.navigate',{url});
  await sleep(delay);
  if(preExpr){
    const r=await send('Runtime.evaluate',{expression:preExpr,returnByValue:true,awaitPromise:true});
    if(r&&r.exceptionDetails) console.log('EVAL ERR '+JSON.stringify(r.exceptionDetails));
    await sleep(700);
  }
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync(outPng,Buffer.from(shot.data,'base64'));
  console.log('SHOT '+outPng+' '+W+'x'+H);
  try{ws.close();}catch(e){}
  chrome.kill(); await sleep(200); process.exit(0);
}
main().catch(e=>{console.log('ERR '+e.message);process.exit(1);});
