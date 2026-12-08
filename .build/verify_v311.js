/* v3.1.4 专项验证：暂停默认开 / 删除圈出说明 / 设置右侧 i 游戏说明弹窗
   静态结构断言 + 帮助文案逐字比对 */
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
ok(html.includes('<!-- MathBrain v3.1.5 -->'),'HTML 版本注释');
ok(H.includes("const GAME_VERSION='3.1.5';"),'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.5',GAME_VERSION==='3.1.5');"),'自检版本断言');
ok(H.includes('>v3.1.5</span>'),'调试台标题版本');
ok(/versionCode\s+70/.test(gradle),'Gradle versionCode 70');
ok(/versionName\s+"3\.1\.5"/.test(gradle),'Gradle versionName 3.1.4');
ok(bridge.includes('return "3.1.5";'),'MainActivity 版本');
ok(mcp.includes("version: '3.1.5'"),'MCP 版本');

/* 2. 暂停立即生效默认开 */
ok(H.includes("const DEFAULT_SETTINGS={pauseNow:true,music:30,sfx:30,voice:30,font:100,model:100,bgmPitch:0,sfxPitch:0,dv:3,username:'玩家'};"),'出厂默认 pauseNow=true');
ok(H.includes('<input type="checkbox" id="setPauseNow" checked><span class="set-val" id="setPauseNowVal">开</span>'),'设置面板静态默认显示开');
ok(H.includes("el('setPauseNow').checked=settings.pauseNow;")&&H.includes("settings.pauseNow?'开':'关'"),'同步逻辑仍按存档回显');

/* 3. 删除截图圈出的说明行 */
ok(!H.includes('单机娱乐榜单，昵称只保存在本机。'),'圈出的昵称说明已删除');
ok(H.includes('<label for="setUsername">排行榜昵称</label><input type="text" id="setUsername" maxlength="12" placeholder="玩家"></div>'),'昵称输入框保留');

/* 4. 游戏说明入口 */
ok(H.includes('<button class="help-btn" id="helpBtn" type="button" title="游戏说明" aria-label="游戏说明">i</button>'),'设置标题右侧小 i 按钮');
ok(H.includes('<h2>⚙️ 设置 <button class="help-btn"'),'小 i 位于设置标题右边');
ok(/\.help-btn\{[^}]*width:20px;height:20px[^}]*\}/.test(H),'小 i 样式为 20px 圆形');
ok(H.includes('<div class="help-modal" id="helpModal">'),'游戏说明弹窗存在');
ok(H.includes('<pre class="help-text" id="helpText">'),'说明正文使用逐字保留格式');
ok(H.includes("const modal=document.getElementById('helpModal'), btn=document.getElementById('helpBtn');"),'绑定说明入口');
ok(H.includes("btn.addEventListener('click',open);"),'点击 i 打开说明');
ok(H.includes("if(closeBtn) closeBtn.addEventListener('click',close);"),'关闭按钮可用');
ok(H.includes("modal.addEventListener('click',e=>{ if(e.target===modal) close(); });"),'点击遮罩关闭');
ok(H.includes("document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&modal.style.display==='flex') close(); });"),'Esc 关闭');
ok(H.includes('initSettingsAndHelp'),'初始化同时绑定设置与说明');

/* 5. 用户提供的说明原文逐字比对 */
const expected=`练习模式：
现版本支持直接计算，比大小，解方程和方程组的玩法。根据您的需要，可选择简单，普通或困难模式（由于简单模式的受众是初入数学大门的小学生，不支持解方程/方程组），选择的难度越高，游玩同样关卡可获得的金币越多。
排位战：
纯粹的技术比拼！如果您觉得宠物挑战排行榜比的是练度，那么段位比的是速度，段位一共分为快乐儿童至最强大脑多个等级，首次达到新段位还能获得金币奖励。
秘境挑战：
在秘境关卡中，您需要通过正确回答一定数量的问题以击败敌人。一开始会显示1-40关，只有当已解锁的最后一关被通过，下一关才会出现。挑战的难度越高，题目越具有挑战性，且敌方的生命值和伤害也越高。在部分高难度挑战题目中，可能会出现“🔥”遮住数字，此时就需要根据提示推断出被遮住的数字和答案。答案一定是唯一的。
终极挑战：
考验玩家终极策略和计算能力的时候到了！每天只有一次挑战机会，答对不回血，敌方伤害和题目逐渐增强。在这个模式中不仅会出现“🔥”遮住数字，而且没有答案包含什么数字的提示，只有一定的试错和使用🧊技能才能得到答案。完成挑战可获得水晶，水晶可用于升级技能。
为什么我的暂停按了没反应？
为了防止玩家不断的暂停计算从而达到几乎无限血量效果获取高分，在按下暂停后需要进入下一关暂停才生效。您也可以在设置中打开扣血立即暂停的方式。
关于宠物：
升级需要金币，金币可通过游玩获得和打开礼盒。另外，首次通过任意40及以上的秘境关卡，您都可以获得一个钥匙。宠物达到特定等级时，需要消耗钥匙才能继续升级。
技能和礼物：
每完成30道题都可以拿到一个礼盒，任意难度都可以。拿到礼盒之后，需要等待一段时间才能打开，也可以使用金币加速这个过程。无内容加成时，即小猫等级为1级时，礼盒中包含的物品的概率如下：
30-60金币 40.00%
2-4张随机稀有卡 30.00%
1-3张随机史诗卡 20.00%
2张万能卡 10.00%
稀有/史诗卡获取数量的上限为下限+2，获取的概率从少到多分别是57.14%，28.57%，14.29%。
获得的技能卡可用于升级技能。
排行榜：
排行榜分数的计算公式为(a+b)*100，其中a为最高达到的终极挑战关卡，b为宠物猫的等级。
关于设置：
如果现有的音乐/音效的音量和音调或者字体/人物模型大小让您感到不适，可以点击主页面的设置进行调整。`;
const m=H.match(/<pre class="help-text" id="helpText">([\s\S]*?)<\/pre>/);
ok(!!m,'说明正文可抽取');
if(m) ok(m[1]===expected,'说明正文与用户原文逐字一致（长度 '+m[1].length+' / '+expected.length+'）');
ok(H.includes('<h2>游戏说明</h2>'),'说明弹窗标题');

console.log('\n=== v3.1.4 结果 === 通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
