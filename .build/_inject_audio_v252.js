/* v2.5.2：把压缩后的 BGM/音效以 base64 内嵌进主源码，并替换旧 AudioSys 段 */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const htmlPath=root+'/数学_升级版.html';
const bgm=fs.readFileSync(__dirname+'/_audio_tool/out/bgm.mp3');
const sfx=fs.readFileSync(__dirname+'/_audio_tool/out/sfx.wav');
const b64=(b)=>b.toString('base64');

let html=fs.readFileSync(htmlPath,'utf8');
let block=fs.readFileSync(__dirname+'/_audio_block.js','utf8');
block=block.replace('__BGM_B64__','data:audio/mpeg;base64,'+b64(bgm))
           .replace('__SFX_B64__','data:audio/wav;base64,'+b64(sfx));
if(block.includes('__BGM_B64__')||block.includes('__SFX_B64__')) throw new Error('placeholder 未替换');

const startMark='/* ================= v2.5.0 Web Audio';
const endMark='// 每次触摸都尝试恢复音频';
const i=html.indexOf(startMark);
const j=html.indexOf(endMark);
if(i<0||j<0||j<i) throw new Error('音频段标记未找到');
const head=html.slice(0,i), tail=html.slice(j);
const blockCrlf=block.replace(/\r\n/g,'\n').replace(/\n/g,'\r\n');
html=head+blockCrlf+tail;
fs.writeFileSync(htmlPath,html,'utf8');
const st=fs.statSync(htmlPath);
console.log('已注入：BGM '+bgm.length+'B → b64 '+b64(bgm).length+' 字符；音效 '+sfx.length+'B');
console.log('HTML 现在 '+st.size+' 字节');
