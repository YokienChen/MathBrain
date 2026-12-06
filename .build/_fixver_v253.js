const fs=require('fs');
const files=fs.readdirSync('.build').filter(f=>/^verify_v.*\.js$/.test(f));
let n=0;
for(const f of files){
  const q='.build/'+f;
  let t=fs.readFileSync(q,'utf8');
  const before=t;
  t=t.split('2\\.5\\.2').join('2\\.5\\.3');   // 文件里的字面量就是 2\.5\.2
  t=t.split('versionName2.5.2').join('versionName2.5.3');
  if(t!==before){ fs.writeFileSync(q,t,'utf8'); n++; }
}
console.log('fixed', n);
