const fs=require('fs');
let h=fs.readFileSync('数学_升级版.html','utf8');
const collector='<script>window.__errs=[];window.addEventListener("error",function(e){window.__errs.push(String(e.message)+" @"+(e.lineno||0));});window.addEventListener("unhandledrejection",function(e){window.__errs.push("reject:"+String(e.reason));});</script>\n';
h=h.replace('<head>','<head>\n'+collector);
const test=fs.readFileSync('.build/_v300_runtime_test.js','utf8');
h=h.replace(/<\/body>\s*<\/html>\s*$/,'<script>'+test+'</script></body>\n</html>\n');
fs.writeFileSync('.build/v300_test.html',h,'utf8');
console.log('ok',h.length);
