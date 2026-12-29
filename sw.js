/* Keeps a copy of the site on the device, so that the app opens at once and works without internet.
   After each start it looks for a newer version in the background. A new version is only used when all of it has arrived. */
'use strict';
const STORE = 'kmaps', VOICE = 'kmaps-voice', ROOT = self.registration.scope, FILES = [
  './',
  'css/fonts.css',
  'css/guide.css',
  'css/phone.css',
  'css/scenes.css',
  'css/site.css',
  'fonts/jetbrains-mono-500.woff2',
  'fonts/jetbrains-mono-700.woff2',
  'fonts/jetbrains-mono-greek-500.woff2',
  'fonts/jetbrains-mono-greek-700.woff2',
  'fonts/lexend-400.woff2',
  'fonts/lexend-500.woff2',
  'fonts/lexend-600.woff2',
  'fonts/lexend-700.woff2',
  'fonts/unbounded-600.woff2',
  'fonts/unbounded-800.woff2',
  'js/algebra.js',
  'js/app.js',
  'js/board.js',
  'js/calc.js',
  'js/circuit.js',
  'js/content.js',
  'js/course.js',
  'js/draw.js',
  'js/find.js',
  'js/fx.js',
  'js/gl.js',
  'js/guide.js',
  'js/journey.js',
  'js/laws.js',
  'js/logic.js',
  'js/make.js',
  'js/missions.js',
  'js/play.js',
  'js/quiz.js',
  'js/say.js',
  'js/scene.js',
  'js/ui.js',
  'js/vendor/three.js',
  'js/install.js',
  'voice/list.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-180.png',
].map(f => new URL(f, ROOT).href);
const mark = r => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '';
async function load(files) { const out = await Promise.all(files.map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return [u, r]; })); return out; }
let last = 0;
async function refresh() {
  if (Date.now() - last < 600000) return; last = Date.now(); let got; try { got = await load(FILES); } catch (_) { return; }
  const c = await caches.open(STORE); let fresh = false; for (const [u, r] of got) { const old = await c.match(u); if (!old || mark(old) !== mark(r)) { fresh = true; break; } }
  if (!fresh) return; for (const [u, r] of got) await c.put(u, r); (await self.clients.matchAll()).forEach(w => w.postMessage('new-version'));
}
self.addEventListener('install', e => { e.waitUntil((async () => { const got = await load(FILES), c = await caches.open(STORE); for (const [u, r] of got) await c.put(u, r); await self.skipWaiting(); })()); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
/* The voice: a sentence that was read once stays on the device, so that it can be read again without internet. */
async function clip(q) { const c = await caches.open(VOICE), hit = await c.match(q.url); if (hit) return hit; const r = await fetch(q); if (r.ok) c.put(q.url, r.clone()).catch(() => { /* no room left */ }); return r; }
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method === 'GET' && u.href.startsWith(ROOT + 'voice/') && u.pathname.endsWith('.mp3')) return e.respondWith(clip(q)); if (q.method !== 'GET' || !u.href.startsWith(ROOT)) return; const page = q.mode === 'navigate', key = page ? ROOT : u.origin + u.pathname; if (page && u.pathname !== new URL(ROOT).pathname && !u.pathname.endsWith('/index.html')) return;
  e.respondWith((async () => { const c = await caches.open(STORE), hit = await c.match(key); return hit || fetch(q); })()); if (page) e.waitUntil(refresh());
});
