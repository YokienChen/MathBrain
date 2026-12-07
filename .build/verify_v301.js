/* v3.0.1 专项验证：音效音量 / 音调对全部音效（含合成音与语音）生效
   静态结构断言 + 纯函数抽取执行（sfxRate / sampleSfx 半音换算） */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('FAIL:', m); } }
function close(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-6); }
const html = fs.readFileSync(root + '/数学_升级版.html', 'utf8');
const H = html.replace(/\r/g, '');
const gradle = fs.readFileSync(root + '/.build/app/app/build.gradle', 'utf8');
const bridge = fs.readFileSync(root + '/.build/app/app/src/main/java/com/mathbrain/game/MainActivity.java', 'utf8');
const mcp = fs.readFileSync(root + '/.build/mcp/server.js', 'utf8');
const release = fs.readFileSync(root + '/.build/app/app/src/main/assets/index.html', 'utf8');
const debug = fs.readFileSync(root + '/.build/app/app/src/debug/assets/index.html', 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];

/* ---------------- 1. 版本 ---------------- */
ok(html.includes('<!-- MathBrain v3.1.0 -->'), 'HTML 顶部版本注释');
ok(H.includes("const GAME_VERSION='3.1.0';"), 'GAME_VERSION');
ok(H.includes("t('版本号 v3.1.0',GAME_VERSION==='3.1.0');"), '自检版本断言');
ok(H.includes('>v3.1.0</span>'), '调试台标题版本');
ok(/versionCode\s+65/.test(gradle), 'Gradle versionCode 64');
ok(/versionName\s+"3\.1\.0"/.test(gradle), 'Gradle versionName 3.1.0');
ok(bridge.includes('return "3.1.0";'), 'MainActivity 版本');
ok(mcp.includes("version: '3.1.0'"), 'MCP 版本');
ok(release.includes("const GAME_VERSION='3.1.0';"), '正式资源已同步');
ok(debug.includes("const GAME_VERSION='3.1.0';"), '调试资源已同步');

/* ---------------- 2. 统一入口 ---------------- */
ok(/sampleSfx\(extra,gain,dest,delay\)\{ return this\.sample\(this\.sfxRate\(extra\),gain,dest,delay\); \}/.test(js),
  '新增 sampleSfx 统一入口');
ok((js.match(/this\.sample\(this\.sfxRate\(/g) || []).length === 1,
  '只有 sampleSfx 内部出现 sample(sfxRate)，音效均不绕过');

const sfxBody = (js.match(/  sfx\(name\)\{[\s\S]*?\n  \},/) || [''])[0];
const voiceBody = (js.match(/  voice\(kind\)\{[\s\S]*?\n  \},/) || [''])[0];
ok(!!sfxBody, 'sfx() 存在');
ok(!!voiceBody, 'voice() 存在');
ok(!/this\.sample\(/.test(sfxBody), 'sfx() 内不再直接调 sample');
ok(!/this\.sample\(/.test(voiceBody), 'voice() 内不再直接调 sample');
ok((sfxBody.match(/this\.sampleSfx\(/g) || []).length === 5, 'sfx() 五类分支全部走 sampleSfx');
['0,0.60', '-3,0.45', '-2,0.50', '-6,0.35', '2,0.40'].forEach(a =>
  ok(sfxBody.includes('sampleSfx(' + a), 'sfx 分支覆盖 ' + a));

/* ---------------- 3. 合成炸弹跟随音调 ---------------- */
const boomBody = (js.match(/  boom\(rate\)\{[\s\S]*?\n  \},/) || [''])[0];
ok(!!boomBody, 'boom(rate) 带音调参数');
ok(/const r=\(Number\(rate\)>0\?Number\(rate\):1\);/.test(boomBody), 'boom 音调参数有兜底');
ok(boomBody.includes('420*r'), 'boom 低通跟随音调');
ok(boomBody.includes('112*r'), 'boom 扫频起点跟随音调');
ok(boomBody.includes('36*r'), 'boom 扫频终点跟随音调');
ok(boomBody.includes('220*r'), 'boom 噪声低通跟随音调');
ok(boomBody.includes('n.playbackRate.value=r'), 'boom 噪声速率跟随音调');
ok(sfxBody.includes('this.boom(this.sfxRate(0))'), '炸弹音效把音调传给 boom');

/* ---------------- 4. 语音并入音效音量 ---------------- */
ok(/this\.voiceGain\.gain\.value=settings\.sfx\/100\*0\.80\*GAIN_TRIM;/.test(js),
  '语音增益按音效音量计算');
ok(voiceBody.includes('settings.sfx<=0'), '语音随音效音量静音');
ok(!/settings\.voice<=0/.test(js), '不再用已废弃的 settings.voice 开关');
ok(!/voiceGain\.gain\.value=settings\.voice/.test(js), '语音增益不再引用 settings.voice');

/* ---------------- 5. 半音换算与宿主传递 ---------------- */
const rateSrc = (js.match(/sfxRate\(extra\)\{[^}]*\}/) || [''])[0];
const ssSrc = (js.match(/sampleSfx\(extra,gain,dest,delay\)\{[^}]*\}/) || [''])[0];
ok(!!rateSrc && !!ssSrc, '可抽取 sfxRate / sampleSfx');
if (rateSrc && ssSrc) {
  const sandbox = { settings: { sfxPitch: 0 }, Math };
  const objSrc = '(function(){ return ({ ' + rateSrc + ', ' + ssSrc +
    ', hits: [], sample:function(rate,gain,dest,delay){ this.hits.push({rate:rate,gain:gain,dest:!!dest,delay:delay||0}); return null; } }); })()';
  const o = vm.runInNewContext(objSrc, sandbox);
  o.sampleSfx(0, 0.60);
  ok(close(o.hits[0].rate, 1), '0 档 = 原速 1.0');
  sandbox.settings.sfxPitch = 10;
  o.hits.length = 0; o.sampleSfx(0, 0.60); o.sampleSfx(-6, 0.35); o.sampleSfx(2, 0.40);
  ok(close(o.hits[0].rate, Math.pow(2, 10 / 12), 1e-6), '+10 档星光 1.7818');
  ok(close(o.hits[1].rate, Math.pow(2, 4 / 12), 1e-6), '+10 档炸弹素材 1.2599');
  ok(close(o.hits[2].rate, Math.pow(2, 12 / 12), 1e-6), '+10 档点击正好 2.0');
  sandbox.settings.sfxPitch = -10;
  o.hits.length = 0; o.sampleSfx(0, 0.60);
  ok(close(o.hits[0].rate, Math.pow(2, -10 / 12), 1e-6), '-10 档星光 0.5612');
  // 非法值兜底 0 档
  sandbox.settings.sfxPitch = 'abc';
  o.hits.length = 0; o.sampleSfx(0, 0.60);
  ok(close(o.hits[0].rate, 1), '音调非法值按 0 档处理');
  // dest / delay 透传（语音两声错开）
  sandbox.settings.sfxPitch = 0;
  o.hits.length = 0; o.sampleSfx(2, 0.32, 'VOICE', 0.14);
  ok(o.hits[0].dest === true && close(o.hits[0].delay, 0.14), 'dest 与 delay 正确透传');
}

console.log('\n=== v3.1.0 结果 === 通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);
