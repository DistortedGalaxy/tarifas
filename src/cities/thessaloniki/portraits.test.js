import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

process.env.CITY_ID = 'thessaloniki'; // before anything asks which city it is
const { inPublic } = await import('../../../tools/whole.mjs');
if (!existsSync(inPublic('map/graph.json'))) test('its map is not here yet', { skip: true });
else {
  // the worker without a page, as in centre.test.js
  const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (s) => ({ width: s.length * 12 }) : `${String(k)}`.startsWith('create') ? () => ({ addColorStop() {} }) : (t[k] ?? (() => {}))), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.ImageBitmap ??= class {};
  globalThis.OffscreenCanvas ??= class { getContext() { return ctx; } transferToImageBitmap() { return new ImageBitmap(); } };
  globalThis.fetch = async (u) => { const f = new URL(`../../../public${new URL(u, 'http://x').pathname}`, import.meta.url); return existsSync(f) ? new Response(readFileSync(f)) : new Response(null, { status: 404 }); };
  const { work } = await import('../../world/chunk.worker.js'), ask = (m) => new Promise((ok) => work(m, ok));
  await ask({ type: 'init', height: new Uint8Array(readFileSync(inPublic('map/height.bin'))).buffer, look: true, squares: 3, fine: true });
  const { inOrder } = await import('../../world/portraits/checks.js'), { MOVED } = await import('./portraits/moved.js');
  await inOrder(await import('./portraits/index.js'), MOVED, ask, { more: ['ladadika-axiou park', 'ladadika-votsi music'] }); // a ramp that winds up over its roof, and offices behind a lower front
}
