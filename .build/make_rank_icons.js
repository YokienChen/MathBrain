/* v4.0.0 段位图标处理
   1) 找到非白外接框裁掉白边
   2) 在成品图上定位右下角「豆包 AI 生成」亮字像素，用镜像行修补
   3) 输出 192×192 JPEG（前 7 个）与应用图标 192 PNG，附 base64
   产物：.build/rank_icons/*.jpg|png + rank_icons_data.js */
const fs = require('fs');
const path = require('path');
const jpeg = require('./imglib/node_modules/jpeg-js');
const { PNG } = require('./imglib/node_modules/pngjs');

const SRC = [
  '04968973f54a1f8b4ee919da282e0020.jpg',
  '04abd51cb314f4f1088c5ae8d9a2fe3b.jpg',
  '470b33630452dd0edd2027824285cdcb.jpg',
  '47d2f0753ce3da8253bd7debd682de35.jpg',
  '50c52a2f90aa5f40b6c00710ba82f923.jpg',
  '51d7c45ed15f0438a1cd88c2c0962085.jpg',
  'c8cfe1ca6db7bb96369c18a2fe1b117f.jpg',
].map(f => 'C:/Users/lenovo/Documents/xwechat_files/wxid_1ymg8dzcsgjx22_0185/temp/RWTemp/2026-12/5d382e1ecbc2af973e0a6c1001cd5aa6/' + f);
const APPICON = 'C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/.build/app/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png';
const OUT = path.resolve(__dirname, 'rank_icons');
const SIZE = 192;
fs.mkdirSync(OUT, { recursive: true });

function decodeAny(file) {
  const buf = fs.readFileSync(file);
  if (/\.png$/i.test(file)) {
    const png = PNG.sync.read(buf);
    return { width: png.width, height: png.height, data: png.data };
  }
  const img = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
  return { width: img.width, height: img.height, data: img.data };
}

/* 非白外接框（忽略右下角水印区） */
function bbox(img) {
  const { width: W, height: H, data } = img;
  const skipX = W * 0.72, skipY = H * 0.88;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x > skipX && y > skipY) continue;
      const i = (y * W + x) * 4;
      if (data[i] > 246 && data[i + 1] > 246 && data[i + 2] > 246) continue;
      if (x < x0) x0 = x; if (y < y0) y0 = y;
      if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
  }
  return { x0, y0, x1, y1 };
}

function sample(img, sx, sy) {
  const { width: W, height: H, data } = img;
  const x = Math.max(0, Math.min(W - 1, sx)), y = Math.max(0, Math.min(H - 1, sy));
  const i = (y * W + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

function resize(img, cx, cy, cw, ch, size) {
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    const fy = cy + (y + 0.5) * ch / size - 0.5;
    const y0 = Math.floor(fy), ty = fy - y0;
    for (let x = 0; x < size; x++) {
      const fx = cx + (x + 0.5) * cw / size - 0.5;
      const x0 = Math.floor(fx), tx = fx - x0;
      const p00 = sample(img, x0, y0), p10 = sample(img, x0 + 1, y0);
      const p01 = sample(img, x0, y0 + 1), p11 = sample(img, x0 + 1, y0 + 1);
      const o = (y * size + x) * 4;
      for (let c = 0; c < 4; c++) {
        const a = p00[c] * (1 - tx) + p10[c] * tx;
        const b = p01[c] * (1 - tx) + p11[c] * tx;
        out[o + c] = Math.round(a * (1 - ty) + b * ty);
      }
    }
  }
  return out;
}

/* 近白底上的浅灰残影：直接归纯白，避免水印留痕 */
function whitishClean(buf, size, thr, satMax){
  for(let i=0;i<buf.length;i+=4){
    const r=buf[i], g=buf[i+1], b=buf[i+2];
    const mx=Math.max(r,g,b), mn=Math.min(r,g,b);
    if(mn>=thr && mx-mn<=satMax){ buf[i]=255; buf[i+1]=255; buf[i+2]=255; }
  }
}

/* 右下角水印：7×7 中值滤波（去细字保留纹理边缘），按角距羽化混合 */
function medianCorner(buf, size){
  const src=Buffer.from(buf);
  const R=3, S2=size*size;
  const med=(arr)=>{ arr.sort((a,b)=>a-b); return arr[(arr.length-1)>>1]; };
  const r=[], g=[], b=[];
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const dx=(size-1-x), dy=(size-1-y);
      const d=Math.sqrt(dx*dx+dy*dy)/size;         // 0=角上
      if(d>0.36) continue;
      const w=Math.min(1,Math.max(0,(0.36-d)/0.12)); // 越靠角越强
      if(w<=0) continue;
      r.length=0; g.length=0; b.length=0;
      for(let oy=-R;oy<=R;oy++){
        const sy=Math.min(size-1,Math.max(0,y+oy));
        for(let ox=-R;ox<=R;ox++){
          const sx=Math.min(size-1,Math.max(0,x+ox));
          const i=(sy*size+sx)*4;
          r.push(src[i]); g.push(src[i+1]); b.push(src[i+2]);
        }
      }
      const i=(y*size+x)*4;
      buf[i]  =Math.round(src[i]*(1-w)+med(r)*w);
      buf[i+1]=Math.round(src[i+1]*(1-w)+med(g)*w);
      buf[i+2]=Math.round(src[i+2]*(1-w)+med(b)*w);
      buf[i+3]=255;
    }
  }
}

const result = { tiers: [], app: null };
for (let i = 0; i < SRC.length; i++) {
  const img = decodeAny(SRC[i]);
  const bb = bbox(img);
  const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
  const side = Math.max(bw, bh);
  const inset = Math.round(side * 0.008);
  const data = resize(img,
    bb.x0 + bw / 2 - side / 2 + inset,
    bb.y0 + bh / 2 - side / 2 + inset,
    side - inset * 2, side - inset * 2, SIZE);
  medianCorner(data, SIZE);
  whitishClean(data, SIZE, 236, 10);
  const enc = jpeg.encode({ width: SIZE, height: SIZE, data: Buffer.from(data) }, 84);
  const f = path.join(OUT, 'tier' + i + '.jpg');
  fs.writeFileSync(f, enc.data);
  result.tiers.push({ i, file: f, kb: +(enc.data.length / 1024).toFixed(1) });
}

{
  const img = decodeAny(APPICON);
  const bb = bbox(img);
  const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
  const side = Math.max(bw, bh);
  const data = resize(img, bb.x0 + bw / 2 - side / 2, bb.y0 + bh / 2 - side / 2, side, side, SIZE);
  const png = new PNG({ width: SIZE, height: SIZE });
  png.data = Buffer.from(data);
  const f = path.join(OUT, 'brain.png');
  fs.writeFileSync(f, PNG.sync.write(png));
  result.app = { file: f, kb: +(fs.statSync(f).size / 1024).toFixed(1) };
}

/* 生成内嵌数据脚本 */
const lines = [];
lines.push('/* v4.0.0 段位图标（base64 内嵌，7 个段位 + 最强大脑=应用图标） */');
lines.push('const RANK_ICON_JPEG=[');
for (let i = 0; i < 7; i++) {
  const b = fs.readFileSync(path.join(OUT, 'tier' + i + '.jpg')).toString('base64');
  lines.push("'data:image/jpeg;base64," + b + "',");
}
lines.push('];');
lines.push("const RANK_ICON_BRAIN='data:image/png;base64," + fs.readFileSync(path.join(OUT, 'brain.png')).toString('base64') + "';");
fs.writeFileSync(path.join(OUT, 'rank_icons_data.js'), lines.join('\n'));
console.log(JSON.stringify(result, null, 1));
