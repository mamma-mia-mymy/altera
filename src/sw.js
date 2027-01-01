/* ALTERA offline shell. Built by vite.config.ts, which fills in the version and file list. */
const VERSION = '__VERSION__';
const FILES = '__FILES__';
const SHELL = `altera-shell-${VERSION}`;
const ENGINE = 'altera-voice-engine';
const abs = (f) => new URL(f, self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // Small batches: Safari can drop requests when dozens start at once.
    for (let i = 0; i < FILES.length; i += 8) await cache.addAll(FILES.slice(i, i + 8).map((f) => new Request(abs(f), { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('altera-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'update-now') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const { request } = e; const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    e.respondWith((async () => (await (await caches.open(SHELL)).match(abs('index.html'))) || fetch(request))());
    return;
  }
  if (url.pathname.includes('/audio/samples/')) { e.respondWith(sample(request, url)); return; }
  if (url.pathname.endsWith('.mp3')) return; // the app saves narration itself, in IndexedDB
  e.respondWith((async () => {
    const hit = await (await caches.open(SHELL)).match(url.href.split('?')[0]);
    if (hit) return hit;
    if (/kokoro|\/voice-engine\//.test(url.pathname)) {
      const cache = await caches.open(ENGINE); const saved = await cache.match(url.href);
      if (saved) return saved;
      const res = await fetch(request); if (res.ok) cache.put(url.href, res.clone()); return res;
    }
    return fetch(request);
  })());
});

/* Safari asks for audio in byte ranges, which a cached file has to answer itself. */
async function sample(request, url) {
  const hit = await (await caches.open(SHELL)).match(url.href); if (!hit) return fetch(request);
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get('range') || ''); if (!range) return hit;
  const all = await hit.arrayBuffer(); const from = +range[1]; const to = Math.min(range[2] ? +range[2] : all.byteLength - 1, all.byteLength - 1);
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'content-length': String(to - from + 1), 'content-range': `bytes ${from}-${to}/${all.byteLength}` } });
}
