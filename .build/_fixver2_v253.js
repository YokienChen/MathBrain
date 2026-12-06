const fs=require('fs');
const files=fs.readdirSync('.build').filter(f=>/^verify_v.*\.js$/.test(f));
let n=0;
for(const f of files){
  const q='.build/'+f;
  let t=fs.readFileSync(q,'utf8');
  const before=t;
  t=t.split('2.5.2').join('2.5.3');                    // 残余版本引用
  t=t.split('2\\.5\\.2').join('2\\.5\\.3');              // 正则字面量
  // v2.5.3 音调映射改为对称（0=原音高，每档 1 半音）
  t=t.replace(
    "ok(H.includes('const p=Number.isFinite(v)?v:10; return Math.pow(2,((p-10)*0.6+(extra||0))/12);'),'音效半音换算（0 档位不被兜底）');",
    "ok(H.includes('const p=Number.isFinite(v)?v:0; return Math.pow(2,(p+(extra||0))/12);'),'音效半音换算（0 档 = 原音高，每档 1 半音）');"
  );
  if(t!==before){ fs.writeFileSync(q,t,'utf8'); n++; }
}
console.log('fixed', n);
