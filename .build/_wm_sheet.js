/* 把每张图标右下角 45%×14% 区域放大 4 倍，拼成一张检查图 */
const fs=require('fs'),path=require('path');
const jpeg=require('./imglib/node_modules/jpeg-js');
const {PNG}=require('./imglib/node_modules/pngjs');
const dir=path.resolve('rank_icons');
const tiles=[];
for(let i=0;i<7;i++){
  const img=jpeg.decode(fs.readFileSync(path.join(dir,'tier'+i+'.jpg')),{useTArray:true,formatAsRGBA:true});
  const S=img.width, cw=Math.round(S*0.45), ch=Math.round(S*0.16);
  const x0=S-cw, y0=S-ch, Z=4;
  const t={w:cw*Z,h:ch*Z,data:Buffer.alloc(cw*Z*ch*Z*4)};
  for(let y=0;y<ch*Z;y++)for(let x=0;x<cw*Z;x++){
    const si=((y0+Math.floor(y/Z))*S+(x0+Math.floor(x/Z)))*4, di=(y*cw*Z+x)*4;
    for(let c=0;c<4;c++) t.data[di+c]=img.data[si+c];
  }
  tiles.push(t);
}
const W=tiles[0].w, H=tiles.reduce((a,t)=>a+t.h,0)+12*7;
const out=Buffer.alloc(W*H*4,255);
let oy=0;
for(const t of tiles){
  for(let y=0;y<t.h;y++){ for(let x=0;x<W;x++){ const di=((oy+y)*W+x)*4, si=(y*t.w+x)*4;
    for(let c=0;c<4;c++) out[di+c]=t.data[si+c]; } }
  oy+=t.h+12;
}
const png=new PNG({width:W,height:H}); png.data=out;
fs.writeFileSync('_wm_check.png',PNG.sync.write(png));
console.log('ok',W,H);
