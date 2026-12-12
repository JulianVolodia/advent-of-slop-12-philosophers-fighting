// Browser tests for the fight logic. They drive the game in headless Chrome over the DevTools Protocol.
// Run: pnpm test   (needs a built game served at GAME_URL, default http://localhost:4173/?test)
// Set CHROME to the Chrome binary if it is not at the default macOS path.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const GAME_URL = process.env.GAME_URL ?? 'http://localhost:4173/?test';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 500);
const GROUND = 236;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/fight-test-${PORT}`, 'about:blank'], { stdio: 'ignore' });

let wsUrl = '';
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl ?? '';
  } catch { /* Chrome not up yet */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
let nextId = 1;
const pending = new Map();
const exceptions = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(String(ev.data));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((res) => {
  const id = nextId++;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});
async function ev(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(`page error: ${r.result.exceptionDetails.text}`);
  return r.result.result.value;
}
async function waitFor(expression, timeoutMs = 6000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await ev(expression)) return;
    await sleep(50);
  }
  throw new Error(`timed out waiting for: ${expression}`);
}
const key = (code, type) => ev(`window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}', bubbles: true }))`);
async function tap(code, ms = 40) {
  await key(code, 'keydown');
  await sleep(ms);
  await key(code, 'keyup');
}

// Opens the game, starts a match and waits for the first round to begin fighting.
async function newMatch() {
  await send('Page.navigate', { url: GAME_URL });
  await sleep(1200);
  await tap('Space');
  await sleep(300);
  await tap('Space');
  await tap('Enter');
  await waitFor("window.__game && window.__game.sub() === 'fight'", 8000);
}

// Puts both fighters next to each other, mid-punch on the active frames, with the given life.
async function setupCollision(hp) {
  await ev(`(() => {
    const [a, b] = window.__game.fighters();
    a.x = 200; b.x = 220; a.facing = 1; b.facing = -1;
    a.hp = ${hp}; b.hp = ${hp};
    a.hit = false; b.hit = false;
    a.state = 'punch'; a.timer = 5;
    b.state = 'punch'; b.timer = 5;
    return true;
  })()`);
}

const results = [];
async function test(name, body) {
  try {
    await body();
    results.push(`ok   ${name}`);
  } catch (err) {
    results.push(`FAIL ${name}\n     ${err.message.split('\n').join('\n     ')}`);
  }
}

// 1. Both fighters K.O. each other in the same frame: a draw, nobody gets a win.
await test('mutual K.O. in the same frame is a draw', async () => {
  await newMatch();
  await setupCollision(7);
  await waitFor("window.__game.sub() === 'ko'", 3000);
  const [a, b] = await ev('window.__game.fighters().map((f) => ({ hp: f.hp, wins: f.wins }))');
  const banner = await ev('window.__game.banner().text');
  assert.equal(a.hp, 0, 'first fighter should be at 0 life');
  assert.equal(b.hp, 0, 'second fighter should be at 0 life');
  assert.equal(banner, 'DRAW', 'the banner should say DRAW');
  assert.equal(a.wins + b.wins, 0, 'nobody should get a win');
  assert.equal(await ev('window.__game.round()'), 1, 'the round is replayed, so it is still round 1');
});

// 2. Two attacks that land together both count.
await test('two punches that land together both take damage', async () => {
  await newMatch();
  await setupCollision(100);
  await sleep(120);
  const [a, b] = await ev('window.__game.fighters().map((f) => ({ hp: f.hp }))');
  assert.ok(a.hp < 100, `first fighter should have taken damage, life is ${a.hp}`);
  assert.ok(b.hp < 100, `second fighter should have taken damage, life is ${b.hp}`);
});

// 3. Player 2 jump-kicks while player 1 only presses forward (D). Nobody may hang in the air.
await test('nobody hangs in the air during a jump kick and forward press', async () => {
  await newMatch();
  // Sample the fighters every frame-ish: count the samples where someone is above the ground
  // without jumping, i.e. hanging.
  await ev(`(() => {
    window.__hang = 0;
    window.__hangTimer = setInterval(() => {
      for (const f of window.__game.fighters()) {
        const airborne = f.y < ${GROUND};
        const jumping = f.state === 'jump' || f.state === 'jkick' || f.state === 'jpunch';
        if (airborne && !jumping) window.__hang++;
      }
    }, 16);
    return true;
  })()`);
  await key('KeyD', 'keydown');
  await sleep(1500);
  for (let i = 0; i < 10; i++) {
    await tap('ArrowUp', 30);
    await sleep(140);
    await tap('KeyL', 30);
    await sleep(380);
  }
  await key('KeyD', 'keyup');
  await sleep(1500);
  await ev('clearInterval(window.__hangTimer)');
  const hang = await ev('window.__hang');
  const ys = await ev('window.__game.fighters().map((f) => f.y)');
  assert.ok(hang < 60, `a fighter hung in the air for ${hang} samples (about ${Math.round(hang * 16)} ms)`);
  for (const y of ys) assert.equal(y, GROUND, 'both fighters should be back on the ground');
});

ws.close();
chrome.kill();

console.log(results.join('\n'));
console.log(exceptions.length ? `page exceptions: ${JSON.stringify(exceptions)}` : 'page exceptions: none');
const failed = results.some((r) => r.startsWith('FAIL')) || exceptions.length > 0;
process.exit(failed ? 1 : 0);
