'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const { androidPages } = require('./android');

const root = path.resolve(__dirname, '..');
const standalone = 'dist/MathBrain.html';
const share = 'webapp-sc/index.html';

function readSource(file, encoding = 'utf8') {
  return fs.readFileSync(path.join(root, 'src', file), encoding);
}

// Keep one classic script. Separate script tags would change hoisting and startup.
function assemble() {
  const included = new Set();
  const template = readSource('index.html');
  const include = /^(?:<!-- include: ([\w/-]+\.html) -->|\/\* include: ([\w/-]+\.(?:css|js)) \*\/)\r?\n/gm;
  const page = template.replace(include, (_, html, code) => {
    const file = html || code;
    if (included.has(file)) throw Error('重复引用 ' + file);
    included.add(file);
    return readSource(file);
  }).replace(/\{\{asset:([\w/-]+\.(?:mp3|wav|jpg))\}\}/g, (_, file) =>
    readSource('assets/' + file, 'base64')
  );
  if (!included.size || /(?:<!--|\/\*) include:|\{\{asset:/.test(page)) {
    throw Error('src/index.html 中有未处理的引用');
  }
  return page;
}

function build() {
  const page = assemble();
  const web = page.replace(/\r\n?/g, '\n')
    .replace('<head>\n', () => '<head>\n' + readSource('deploy/analytics.html'));
  const pages = { [standalone]: page, [share]: web, ...androidPages(page) };
  for (const [file, content] of Object.entries(pages)) {
    const script = content.match(/<script>([\s\S]*?)<\/script>/);
    if (!script) throw Error('找不到主脚本 ' + file);
    new Script(script[1], { filename: file });
  }
  return pages;
}

if (require.main === module) {
  for (const [file, content] of Object.entries(build())) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
    console.log(file, Buffer.byteLength(content), 'bytes');
  }
}
module.exports = { build };
