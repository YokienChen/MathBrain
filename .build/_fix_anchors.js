/* 一次性脚本：把 selftest 里写死版本的截断锚改成版本无关正则 */
const fs=require('fs');
const files=['.build/selftest_v452.js','.build/selftest_v454.js','.build/selftest_v455.js'];
files.forEach(f=>{
  let s=fs.readFileSync(f,'utf8');
  const re=/src\.indexOf\("t\('版本号 [^"]*"\)/g;
  s=s.replace(re,"src.search(/t\\('版本号 v4\\.\\d+\\.\\d+'/)");
  fs.writeFileSync(f,s);
  console.log(f,'→ search anchors:',(s.match(/src\.search\(/g)||[]).length);
});
