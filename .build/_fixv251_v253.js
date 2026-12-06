const fs=require('fs');
let p='.build/verify_v252.js';
let s=fs.readFileSync(p,'utf8');
s=s.split("// v2.5.3：暂停音效").join("// v2.5.2：暂停音效");
s=s.split("// v2.5.3：继续音效").join("// v2.5.2：继续音效");
fs.writeFileSync(p,s,'utf8');
console.log('v252 注释断言修正');

p='.build/verify_v251.js';
s=fs.readFileSync(p,'utf8');
const start=s.indexOf("/* 3. 加成信息整行横排（秘境 / 终极） */");
const end=s.indexOf("/* 4. 双版本资源");
if(start<0||end<0) throw new Error('marker');
const repl=[
"/* 3. 布局（v2.5.3：基础样式回到 v2.5.0 三栏，仅 ≤400px 整行横排兜底） */",
"ok(H.includes('.combat-mid{\\n  flex:1;display:flex;flex-direction:column;'),'秘境恢复三栏中列');",
"ok(H.includes('.ult-mid{flex:1 1 0;display:flex;flex-direction:column;'),'终极恢复三栏中列');",
"ok(!H.includes('.combat{flex-wrap:wrap;align-items:flex-end;}'),'秘境基础样式不再强制换行');",
"ok(H.includes('@media(max-width:400px){'),'新增 ≤400px 兜底媒体查询');",
"ok((H.match(/flex:0 0 100%;order:9;width:100%;min-width:0;/g)||[]).length===2,'≤400px 秘境/终极各一处整行横排');",
"ok(H.includes('.combat-mid .secret-bonus,.combat-mid .passive{font-size:.72rem;margin:0;line-height:1.35;'),'秘境加成 0.72rem 可换行');",
"ok(H.includes(\"sec.bonus.textContent='敌方加成：🛡+'+lines.bonus.hp+'%　🗡+'+lines.bonus.dmg+'%';\"),'敌方加成带标签');",
"ok(H.includes(\"sec.allyBonus.textContent='我方加成：+0%'\"),'我方加成带标签');",
"ok(H.includes(\"sec.catBonus.textContent='🐈 猫猫加成：'\"),'猫猫加成带标签');",
"ok(H.includes(\"sec.passive.textContent='🔥 炽热烈焰：-'\"),'被动技带标签');",
"",
""
].join('\n');
s=s.slice(0,start)+repl+s.slice(end);
fs.writeFileSync(p,s,'utf8');
console.log('v251 布局断言改写');
