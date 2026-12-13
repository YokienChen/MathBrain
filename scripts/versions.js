'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
// Read the Git index so a sparse checkout need not download every APK.
const files = execFileSync('git', ['ls-files', '-z', 'archive/html', 'releases'],
  { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const versions = new Map();
for (const file of files) {
  if (!/\.(apk|html)$/.test(file)) continue;
  const match = file.match(/v(\d+\.\d+\.\d+)/);
  if (!match) throw Error('文件名中缺少版本号 ' + file);
  const version = match[1];
  if (!versions.has(version)) versions.set(version, [[], [], []]);
  const column = file.endsWith('.html') ? 0 : file.includes('调试台') ? 2 : 1;
  const label = column === 0 ? (file.includes('baseline') ? '基线' : 'HTML')
    : path.basename(file).split('_')[0];
  versions.get(version)[column].push('[' + label + '](../' + file + ')');
}

const lines = [
  '# 历史版本', '',
  '按版本号从新到旧排列。早期同一版本可能有两个不同文件名的安装包，均保留原路径。', '',
  '本表由已加入 Git 的文件生成。更新归档后运行 `npm run versions`。', '',
  '| 版本 | 单文件源码 | 正式 APK | 调试 APK |',
  '| --- | --- | --- | --- |'
];
for (const version of [...versions.keys()].sort((a,b) => b.localeCompare(a, 'en', { numeric:true }))) {
  const cells = versions.get(version).map(items => items.join(' · ') || '—');
  lines.push('| v' + version + ' | ' + cells.join(' | ') + ' |');
}
fs.writeFileSync(path.join(root, 'docs/versions.md'), lines.join('\n') + '\n');
console.log(versions.size, '个版本');
