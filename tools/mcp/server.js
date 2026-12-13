#!/usr/bin/env node
/* MathBrain 游戏调试 MCP Server（stdio JSON-RPC）
   通过 CDP 驱动无头 Chrome，调用页面里的 window.MathBrainDebug API。 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const readline = require('readline');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const GAME_FILE = path.join(ROOT, 'dist/MathBrain.html');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = Number(process.env.MATHBRAIN_CDP_PORT || 9333);
const PROFILE = path.join(__dirname, 'chrome-profile');
const SHOT_DIR = path.join(__dirname, 'shots');
if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });

let chrome = null;
let ws = null;
let nextId = 1;
const pending = new Map();

function out(obj) { process.stdout.write(JSON.stringify(obj) + '\n'); }
function err(msg) { process.stderr.write('[mathbrain-mcp] ' + msg + '\n'); }

function httpJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function connectCDP() {
  const url = 'file:///' + GAME_FILE.replace(/\\/g, '/');
  chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + PROFILE,
    '--window-size=560,900',
    url
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 80; i++) {
    try {
      const list = await httpJson('http://127.0.0.1:' + PORT + '/json');
      target = list.find(t => t.type === 'page' && t.url.indexOf('mathbrain') >= 0) || list.find(t => t.type === 'page');
      if (target && target.webSocketDebuggerUrl) break;
    } catch (e) { /* 端口尚未就绪 */ }
    await sleep(250);
  }
  if (!target || !target.webSocketDebuggerUrl) throw new Error('无法连接 Chrome CDP，请检查端口 ' + PORT);

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = e => reject(new Error('WebSocket 错误: ' + (e.message || e)));
  });
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  // 等待游戏脚本初始化完成
  for (let i = 0; i < 40; i++) {
    const r = await cdp('Runtime.evaluate', {
      expression: 'typeof window.MathBrainDebug !== "undefined" ? window.MathBrainDebug.version : ""',
      returnByValue: true
    });
    if (r.result && r.result.value) { err('已连接 MathBrain ' + r.result.value); return; }
    await sleep(250);
  }
  throw new Error('页面未暴露 MathBrainDebug');
}

function cdp(method, params) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
    setTimeout(() => {
      if (pending.has(id)) { pending.delete(id); reject(new Error('CDP 超时: ' + method)); }
    }, 30000);
  });
}

async function evaluate(expression, awaitPromise) {
  const r = await cdp('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: awaitPromise !== false,
    userGesture: true
  });
  if (r.exceptionDetails) {
    throw new Error(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text);
  }
  return r.result && r.result.value;
}

const TOOLS = [
  { name: 'game_status', description: '查看当前游戏状态（模式/难度/关卡/题目/答案/生命/分数）', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_problem', description: '读取当前题目与答案', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_jump', description: '跳转到指定关卡并开始一局', inputSchema: { type: 'object', properties: {
    stage: { type: 'number', description: '目标关卡' },
    mode: { type: 'string', enum: ['calc', 'compare'], description: '心算或比大小' },
    diff: { type: 'string', enum: ['easy', 'normal', 'hard'], description: '难度' },
    fromStart: { type: 'boolean', description: '是否从头开始' }
  }, required: ['stage'] } },
  { name: 'game_set_stage', description: '只改当前关卡并刷新题目', inputSchema: { type: 'object', properties: { stage: { type: 'number' } }, required: ['stage'] } },
  { name: 'game_answer', description: '提交当前题（正确/错误）', inputSchema: { type: 'object', properties: { correct: { type: 'boolean' } } } },
  { name: 'game_auto', description: '自动连续答题，返回完成数与异常数', inputSchema: { type: 'object', properties: {
    n: { type: 'number' }, answer: { type: 'string', enum: ['correct', 'wrong', 'random'] }, delay: { type: 'number' }
  }, required: ['n'] } },
  { name: 'game_stop', description: '停止自动答题', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_force', description: '强制题型/缓冲侧/πe/双指数', inputSchema: { type: 'object', properties: {
    kind: { type: 'string', enum: ['', 'add', 'mul'] }, side: { type: 'string', enum: ['', 'A', 'B'] },
    special: { type: 'boolean' }, double: { type: 'boolean' }
  } } },
  { name: 'game_set_life', description: '设置生命百分比', inputSchema: { type: 'object', properties: { pct: { type: 'number' } }, required: ['pct'] } },
  { name: 'game_add_coins', description: '增减金币（兼容旧调用）', inputSchema: { type: 'object', properties: { n: { type: 'number' } }, required: ['n'] } },
  { name: 'game_currency', description: '任意增减/设定/清零金币、钥匙或水晶', inputSchema: { type: 'object', properties: {
    type: { type: 'string', enum: ['coins', 'keys', 'crystals'], description: '金币/钥匙/水晶' },
    n: { type: 'number', description: '数量；负数=减少，mode=set 时为设定值' },
    mode: { type: 'string', enum: ['add', 'set', 'zero'], description: '默认 add' }
  }, required: ['type', 'n'] } },
  { name: 'game_set_skills', description: '设置猫咪等级与全部技能等级（会自动解锁）', inputSchema: { type: 'object', properties: {
    pet: { type: 'number', description: '猫咪等级，1 起' },
    level: { type: 'number', description: '全部技能统一等级，1 起' }
  } } },
  { name: 'game_unlock_skills', description: '解锁全部技能', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_add_skill_cards', description: '给每个技能卡和万能卡各加 n 张', inputSchema: { type: 'object', properties: {
    n: { type: 'number' }
  }, required: ['n'] } },
  { name: 'game_gift_fill', description: '礼盒槽一键填满（3 个待解锁）', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_gift_clear', description: '清空礼盒槽', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_ult_unlimited', description: '开启/关闭终极挑战无限次数', inputSchema: { type: 'object', properties: { on: { type: 'boolean' } }, required: ['on'] } },
  { name: 'game_secret_auto', description: '秘境自动答题', inputSchema: { type: 'object', properties: {
    n: { type: 'number' }, answer: { type: 'string', enum: ['correct', 'wrong', 'random'] }, delay: { type: 'number', description: '每题间隔毫秒' }
  }, required: ['n'] } },
  { name: 'game_ult_auto', description: '终极挑战自动答题', inputSchema: { type: 'object', properties: {
    n: { type: 'number' }, answer: { type: 'string', enum: ['correct', 'wrong', 'random'] }, delay: { type: 'number', description: '每题间隔毫秒' }
  }, required: ['n'] } },
  { name: 'game_battle_stop', description: '停止所有自动答题', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_selftest', description: '运行页面内置自检', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_screenshot', description: '截图并保存到本地，返回文件路径', inputSchema: { type: 'object', properties: { name: { type: 'string' } } } },
  { name: 'game_export_saves', description: '导出本地存档 JSON', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_import_saves', description: '导入本地存档 JSON', inputSchema: { type: 'object', properties: { json: { type: 'string' } }, required: ['json'] } },
  { name: 'game_clear_saves', description: '清除所有本地存档', inputSchema: { type: 'object', properties: {} } },
  { name: 'game_eval', description: '在页面上下文执行任意 JS 表达式（高级调试）', inputSchema: { type: 'object', properties: { expression: { type: 'string' } }, required: ['expression'] } }
];

async function callTool(name, a) {
  switch (name) {
    case 'game_status': return evaluate('window.MathBrainDebug.status()');
    case 'game_problem': return evaluate('window.MathBrainDebug.problem()');
    case 'game_jump': return evaluate('window.MathBrainDebug.jump(' + JSON.stringify(a.stage) + ',' + JSON.stringify(a.mode || 'calc') + ',' + JSON.stringify(a.diff || 'easy') + ',' + JSON.stringify(!!a.fromStart) + ')');
    case 'game_set_stage': return evaluate('window.MathBrainDebug.setStage(' + JSON.stringify(a.stage) + ')');
    case 'game_answer': return evaluate('window.MathBrainDebug.step(' + JSON.stringify(a.correct !== false) + ')');
    case 'game_auto': return evaluate('window.MathBrainDebug.auto(' + JSON.stringify(a.n) + ',' + JSON.stringify({ answer: a.answer || 'correct', delay: a.delay || 0 }) + ')');
    case 'game_stop': return evaluate('window.MathBrainDebug.stop()');
    case 'game_force': return evaluate('window.MathBrainDebug.force(' + JSON.stringify({ kind: a.kind || '', side: a.side || '', special: !!a.special, double: !!a.double }) + ')');
    case 'game_set_life': return evaluate('window.MathBrainDebug.setLife(' + JSON.stringify(a.pct) + ')');
    case 'game_add_coins': return evaluate('window.MathBrainDebug.addCoins(' + JSON.stringify(a.n) + ')');
    case 'game_currency': return evaluate('window.MathBrainDebug.currency(' + JSON.stringify(a.type || 'coins') + ',' + JSON.stringify(a.n) + ',' + JSON.stringify(a.mode || 'add') + ')');
    case 'game_set_skills': {
      const o = {};
      if (a.pet !== undefined && a.pet !== null && a.pet !== '') o.pet = a.pet;
      if (a.level !== undefined && a.level !== null && a.level !== '') {
        ['spring', 'summer', 'autumn', 'winter', 'steadfast', 'shield', 'cluster', 'clone'].forEach(k => { o[k] = a.level; });
      }
      return evaluate('window.MathBrainDebug.setSkills(' + JSON.stringify(o) + ')');
    }
    case 'game_unlock_skills': return evaluate('window.MathBrainDebug.unlockAllSkills()');
    case 'game_add_skill_cards': return evaluate('window.MathBrainDebug.addSkillCards(' + JSON.stringify(a.n) + ')');
    case 'game_gift_fill': return evaluate('window.MathBrainDebug.giftFill()');
    case 'game_gift_clear': return evaluate('window.MathBrainDebug.giftClear()');
    case 'game_ult_unlimited': return evaluate('window.MathBrainDebug.ultUnlimited(' + JSON.stringify(a.on !== false) + ')');
    case 'game_secret_auto': return evaluate('window.MathBrainDebug.secretAuto(' + JSON.stringify(a.n) + ',' + JSON.stringify({ answer: a.answer || 'correct', delay: a.delay || 0 }) + ')');
    case 'game_ult_auto': return evaluate('window.MathBrainDebug.ultAuto(' + JSON.stringify(a.n) + ',' + JSON.stringify({ answer: a.answer || 'correct', delay: a.delay || 0 }) + ')');
    case 'game_battle_stop': return evaluate('window.MathBrainDebug.stopBattles()');
    case 'game_selftest': return evaluate('window.MathBrainDebug.selfTest()');
    case 'game_export_saves': return evaluate('window.MathBrainDebug.exportSaves()');
    case 'game_import_saves': return evaluate('window.MathBrainDebug.importSaves(' + JSON.stringify(a.json) + ')');
    case 'game_clear_saves': return evaluate('window.MathBrainDebug.clearSaves()');
    case 'game_eval': return evaluate(a.expression);
    case 'game_screenshot': {
      const r = await cdp('Page.captureScreenshot', { format: 'png' });
      const file = path.join(SHOT_DIR, (a.name || ('shot-' + Date.now())).replace(/[^\w.\-]/g, '_') + '.png');
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return { file, bytes: fs.statSync(file).size };
    }
    default: throw new Error('未知工具: ' + name);
  }
}

async function handle(msg) {
  if (msg.method === 'initialize') {
    out({ jsonrpc: '2.0', id: msg.id, result: {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'mathbrain-game', version: '4.6.6' }
    } });
    return;
  }
  if (msg.method === 'notifications/initialized') return;
  if (msg.method === 'tools/list') {
    out({ jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS } });
    return;
  }
  if (msg.method === 'tools/call') {
    try {
      const r = await callTool(msg.params.name, msg.params.arguments || {});
      out({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r, null, 2) }] } });
    } catch (e) {
      out({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: 'ERROR: ' + (e.message || e) }], isError: true } });
    }
    return;
  }
  if (msg.id !== undefined) out({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'Method not found' } });
}

function cleanup() {
  try { if (ws) ws.close(); } catch (e) {}
  try { if (chrome) chrome.kill(); } catch (e) {}
}
process.on('SIGINT', () => { cleanup(); process.exit(0); });
process.on('SIGTERM', () => { cleanup(); process.exit(0); });

(async () => {
  try {
    await connectCDP();
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    rl.on('line', line => {
      if (!line.trim()) return;
      try { handle(JSON.parse(line)); } catch (e) { err('无效请求: ' + e.message); }
    });
    rl.on('close', () => { cleanup(); process.exit(0); });
    err('MCP server ready');
  } catch (e) {
    err('启动失败: ' + e.message);
    cleanup();
    process.exit(1);
  }
})();
