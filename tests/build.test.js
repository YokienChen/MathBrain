'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { build } = require('../scripts/build');
const root = path.resolve(__dirname, '..');
const pages = build();

for (const [file, html] of Object.entries(pages)) {
  test(file + ' 与提交的构建结果一致', () => {
    const saved = fs.readFileSync(path.join(root, file), 'utf8');
    assert.ok(html === saved, file + ' 需要重新构建，请运行 npm run build');
  });
}

test('调试入口只保留在原有目标中', () => {
  const full = pages['数学_升级版.html'];
  const release = pages['android/app/src/main/assets/index.html'];
  assert.ok(full === pages['android/app/src/debug/assets/index.html']);
  assert.ok(full.includes('DBG_CONSOLE_JS_START'));
  assert.ok(!/DBG_CONSOLE_|MathBrainDebug|dbgModal/.test(release));
  assert.ok(release.includes('Trial.init()'));
});

test('分享页与离线版使用相同的游戏代码', () => {
  const web = pages['webapp-sc/index.html'];
  const analytics = fs.readFileSync(path.join(root, 'src/deploy/analytics.html'), 'utf8');
  assert.ok(analytics.trim().length > 0 && web.includes(analytics));
  assert.ok(web.replace(analytics, '') === pages['数学_升级版.html'].replace(/\r\n?/g, '\n'));
});
