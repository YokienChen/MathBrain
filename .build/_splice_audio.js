const fs=require('fs');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
let h=fs.readFileSync(root+'/数学_升级版.html','utf8');
const start=h.indexOf('/* ================= v2.5.0 Web Audio');
const endMark="window.addEventListener('pointerdown',()=>AudioSys.ensure(),{once:true});";
const end=h.indexOf(endMark);
if(start<0||end<0||end<start){ console.error('marker not found',start,end); process.exit(1); }
const block=fs.readFileSync(root+'/.build/_new_audio.js','utf8');
h=h.slice(0,start)+block+h.slice(end+endMark.length);
fs.writeFileSync(root+'/数学_升级版.html',h,'utf8');
console.log('spliced audio block, bytes',block.length);
