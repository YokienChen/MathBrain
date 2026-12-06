const fs=require('fs');
const root='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11';
let h=fs.readFileSync(root+'/数学_升级版.html','utf8');
const p=fs.readFileSync(root+'/.build/_audit_v251.js','utf8');
h=h.replace('</body>','<script>'+p+'</script></body>');
fs.writeFileSync(root+'/.build/v251_audit.html',h,'utf8');
console.log('ok');
