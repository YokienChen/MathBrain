const fs=require('fs');const {PNG}=require('pngjs');
const src=PNG.sync.read(fs.readFileSync(process.argv[2]));
const W=src.width, H=src.height;
const y=Number(process.argv[3]||321);
const out=[];
for(let x=0;x<W;x++){
  const i=(y*W+x)*4; const r=src.data[i],g=src.data[i+1],b=src.data[i+2];
  let cls='?';
  if(r>200&&g>200&&b>200) cls='W';
  else if(b>120&&b>r+40) cls='B';
  else if(r>140&&r>b+50) cls='R';
  if(!out.length||out[out.length-1][0]!==cls) out.push([cls,x,x]);
  else out[out.length-1][2]=x;
}
console.log(out.filter(o=>o[2]-o[1]>3).map(o=>o[0]+'@'+o[1]+'-'+o[2]).join(' '));
