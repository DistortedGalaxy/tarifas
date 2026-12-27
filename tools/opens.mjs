// Opens the built game as a player would, in each city, on a phone and on a computer, waits until there is a street round the cab, and drives off:  npm run build && node tools/opens.mjs
// On 26 December 2026 every test was green and no street came up in any city: only the bundler had put two files into another order. So this looks at what it has made, in Chrome.
// The night after that nothing moved on computers: every picture ended in an error, in a line that is not there for phones. This had only been a phone, and had left as soon as there was a street.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { SIGNS, doorOf } from '../src/cities/signs.js';

const CHROME = process.env.CHROME || 'google-chrome', PORT = 5189, TALKS = 9333;
const LONG = 150e3, OFF = 90e3; // ms until there is a street, and then until the cab has gone FAR metres. Without a graphics card the first takes half a minute
const FAR = 0.3; // no more, as a picture takes a second here and moves the cab by 60 ms: this is about ten of them
const LOOKS = [
  { name: 'phone', width: 390, height: 844, mobile: true, q: 'least' },
  { name: 'computer', width: 640, height: 360, mobile: false, q: 'medium' }, // the lowest that has nothing of what is made for phones and weak cards (SMALL and LEAN in src/level.js). A small window, or it takes minutes
];
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), home = fs.mkdtempSync(join(os.tmpdir(), 'opens-'));
// a database of its own, in which every city is open
const env = { ...process.env, LOCAL_DB: join(home, 'db'), DATABASE_URL: '', DATABASE_URL_UNPOOLED: '' };
execFileSync('node', ['tools/db.mjs'], { env, stdio: 'inherit' });
const db = new PGlite(env.LOCAL_DB);
await db.query('insert into settings (key, value) values ($1, $2)', ['open', JSON.stringify(Object.keys(SIGNS))]);
await db.close();

const runs = (what, args, more) => spawn(what, args, { env: { ...env, ...more }, stdio: 'ignore', detached: true });
const all = [
  runs('npx', ['next', 'start', '-p', PORT]),
  ...Object.keys(SIGNS).map((id) => runs('npx', ['tsx', 'server/index.ts'], { CITY_ID: id })), // nobody drives without a licence. They need no database
  ...LOOKS.map(({ name, width, height }, i) => runs(CHROME, ['--headless=new', '--no-sandbox', '--no-first-run', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--window-size=${width},${height}`, `--user-data-dir=${join(home, name)}`, `--remote-debugging-port=${TALKS + i}`, 'about:blank'])),
];

/** Until it answers, for a minute. */
async function up(url) {
  for (let n = 0; n < 120; n++, await wait(500)) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return r;
  }
  throw new Error(`${url} does not answer`);
}
/** What went wrong in a city, or nothing. */
async function drives(path, { width, height, mobile, q }, talks) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${talks}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(webSocketDebuggerUrl), asked = new Map(), faults = [];
  await new Promise((ok, no) => ((socket.onopen = ok), (socket.onerror = no)));
  let last = 0, from = null, gone = 0;
  const ask = (method, params = {}) => new Promise((ok) => (asked.set(++last, ok), socket.send(JSON.stringify({ id: last, method, params }))));
  socket.onmessage = ({ data }) => {
    const { id, method, params: p, result } = JSON.parse(data);
    if (id) return asked.get(id)?.(result), void asked.delete(id);
    if (method === 'Runtime.exceptionThrown') faults.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && (p.type === 'error' || /^\[(loading|stuck|start)\]/.test(p.args[0]?.value))) faults.push(p.args.map((a) => a.value ?? a.description).join(' '));
    // ten times a second the page tells the city where the cab is, from inside of the picture: if that ends in an error, nothing is told (src/game/licence.js)
    if (method === 'Network.webSocketFrameSent' && /^\[-?\d/.test(p.response.payloadData)) {
      const [x, z] = JSON.parse(p.response.payloadData);
      gone = Math.hypot(x - (from ??= [x, z])[0], z - from[1]);
    }
  };
  const is = async (expression) => (await ask('Runtime.evaluate', { expression, userGesture: true })).result?.value;
  /** Whether it comes to that, and nothing goes wrong on the way. */
  const until = async (ms, there) => {
    for (const end = Date.now() + ms; Date.now() < end && !faults.length; await wait(1000)) if (await there()) return true;
    return false;
  };
  await ask('Runtime.enable'), await ask('Network.enable');
  await ask('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  if (mobile) await ask('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await ask('Page.navigate', { url: `http://localhost:${PORT}${path}?q=${q}` });
  // `still` is the picture of a street that lies over the game until it is ready (main.js)
  const street = await until(LONG, () => is(`location.pathname === '${path}' && document.readyState === 'complete' && !document.querySelector('#still:not(.off)')`));
  if (street) {
    await ask('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
    await until(OFF, async () => (await is(`document.querySelector('.menu:not(.off) .start:not(.going)')?.click()`), gone > FAR));
  }
  const at = faults.length || gone > FAR ? '' : await is(`location.pathname + ' ' + (document.querySelector('.door.on, .menu:not(.off)')?.innerText || '').replace(/\\s+/g, ' ').slice(0, 200)`);
  if (process.env.SHOTS) fs.writeFileSync(join(process.env.SHOTS, `${q}${path.replaceAll('/', '-')}.png`), Buffer.from((await ask('Page.captureScreenshot')).data, 'base64'));
  await fetch(`http://127.0.0.1:${talks}/json/close/${webSocketDebuggerUrl.split('/').pop()}`);
  socket.close();
  return faults[0] || (!street ? `no street after ${LONG / 1000} s, at ${at}` : gone > FAR ? '' : `the cab does not drive: ${gone.toFixed(1)} m in ${OFF / 1000} s, at ${at}`);
}

let bad = 0;
try {
  await Promise.all([up(`http://127.0.0.1:${PORT}/`), ...LOOKS.map((_, i) => up(`http://127.0.0.1:${TALKS + i}/json/version`)), ...Object.keys(SIGNS).map((id) => up(`http://localhost:${doorOf(id).port}/city`))]);
  for (const { path } of Object.values(SIGNS)) await Promise.all(LOOKS.map(async (look, i) => {
    const since = Date.now(), fault = await drives(path, look, TALKS + i);
    console.log(path, `${look.name}:`, fault || 'there is a street, and the cab drives', `${Math.round((Date.now() - since) / 1000)} s`);
    if (fault) bad = 1;
  }));
} finally {
  for (const p of all) try { process.kill(-p.pid); } catch { /* it is gone already */ }
}
process.exit(bad);
