/* v3.1.4 专项验证：开箱卡片金币 SVG 图标按 HTML 渲染
   静态结构断言 + 关键函数源码抽取 */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
let pass=0,fail=0;
function ok(c,m){ if(c) pass++; else { fail++; console.log('FAIL:',m); } }
const html=fs.readFileSync(root+'/数学_升级版.html','utf8');
const H=html.replace(/\r/g,'');
const gradle=fs.readFileSync(root+'/.build/app/app/build.gradle','utf8');
const bridge=fs.readFileSync(root+'/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java','utf8');
const mcp=fs.readFileSync(root+'/.build/mcp/server.js','utf8');

/* 1. 版本 */
ok(html.includes('<!-- MathBrain v3.1.4 -->'),'HTML 版本注释');
ok(H.includes("const GAME_VERSION='3.1.4';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.4',GAME_VERSION==='3.1.4');"),'自检版本断言');
ok(H.includes('>v3.1.4</span>'),'调试台标题版本');
ok(/versionCode\s+69/.test(gradle),'Gradle versionCode 69');
ok(/versionName\s+"3\.1\.4"/.test(gradle),'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.4";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.4'"),'MCP 版本');

/* 2. 图标定义与来源 */
ok(H.includes("const ICO_COIN='<svg class=\"coin-icon\"><use href=\"#coinIcon\"/></svg>';"),'金币图标是 SVG 字符串');
ok(H.includes("const ICO_CRYSTAL='<svg class=\"crystal-icon\"><use href=\"#crystalIcon\"/></svg>';"),'水晶图标是 SVG 字符串');
ok(H.includes("if(it.kind==='coin') return ICO_COIN;"),'giftItemIcon 金币分支返回 SVG');

/* 3. 开箱卡片：必须用 innerHTML，不能 textContent */
ok(H.includes("const ico=document.getElementById('goIco'); if(ico) ico.innerHTML=giftItemIcon(it);"),'开箱卡片用 innerHTML 写入图标');
ok(!H.includes("ico.textContent=giftItemIcon(it)"),'不再用 textContent 写入图标');
ok(!/textContent\s*=\s*(ICO_COIN|ICO_CRYSTAL|giftItemIcon\()/.test(H),'全项目无其他 textContent 写 SVG 图标');
ok(H.includes("<div class=\"go-ico\" id=\"goIco\">"),'开箱图标容器存在');
ok(H.includes('ico.innerHTML=giftItemIcon(it);   // v3.1.2'),'修复处带版本注释便于追溯');

/* 4. 其他展示路径未回归 */
ok(H.includes("list.innerHTML=st.items.map(it=>'<div class=\"go-sum-row\"><span class=\"si\">'+giftItemIcon(it)+'</span>'"),'开箱清单仍用 innerHTML');
ok(H.includes("document.getElementById('ultResultReward').innerHTML=ICO_COIN+' +'+gain.coins+' · '+ICO_CRYSTAL+' +'+gain.crystals;"),'终极结算仍用 innerHTML');
ok(H.includes("petEl.upgrade.innerHTML='升级宠物'+cost;"),'宠物升级按钮仍用 innerHTML');

/* 5. 函数可抽取且语法正确 */
function extractFn(src,name){
  const re=new RegExp('function\\s+'+name+'\\s*\\([^)]*\\)\\s*\\{');
  const m=re.exec(src); if(!m) return null;
  let i=m.index+m[0].length-1,depth=0;
  for(;i<src.length;i++){ if(src[i]==='{')depth++; else if(src[i]==='}'){depth--;if(depth===0){i++;break;}} }
  return src.slice(m.index,i);
}
const js=H.match(/<script>([\s\S]*?)<\/script>/)[1];
['showGiftCard','giftItemIcon'].forEach(fn=>{
  const f=extractFn(js,fn); ok(!!f,'函数 '+fn+' 可抽取');
  if(f){ try{ new Function(f); ok(true,'函数 '+fn+' 语法正确'); }catch(e){ ok(false,'函数 '+fn+' 语法错误 '+e.message); } }
});
try{ new Function(js); ok(true,'整段脚本语法正确'); }catch(e){ ok(false,'整段脚本语法错误 '+e.message); }

console.log('\n=== v3.1.4 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
