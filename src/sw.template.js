// Service worker template. `bun run build` runs scripts/build-sw.ts, which fills in VERSION and
// PRECACHE and writes dist/sw.js. Do not edit dist/sw.js by hand.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const SHELL = 'qs-shell-' + VERSION; // replaced on every deploy
const PAGES = 'qs-pages'; // pages the reader opened; kept across deploys
const ASSETS = 'qs-assets'; // fonts, icons, images; kept across deploys
const BOOKS = 'qs-books'; // chapters saved with the "save book" button; kept across deploys

self.addEventListener('install', (event) => {
  // Not skipWaiting(): the page decides when to switch (update bar), so text never changes mid-chapter.
  event.waitUntil(
    caches.open(SHELL).then((c) =>
      // One failing URL must not break the whole install.
      Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {}))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('qs-shell-') && k !== SHELL).map(retire)))
      .then(() => self.clients.claim()),
  );
});

// Saved pages still link the hashed styles and scripts of the build they came from, so keep
// those before dropping an old shell; otherwise they open unstyled when offline.
async function retire(name) {
  const old = await caches.open(name);
  const keep = await caches.open(ASSETS);
  for (const req of await old.keys()) {
    if (!new URL(req.url).pathname.startsWith('/_astro/')) continue;
    const res = await old.match(req);
    if (res) await keep.put(req, res).catch(() => {});
  }
  await caches.delete(name);
}

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

const isAsset = (url) => /^\/(fonts|icons|images|_astro)\//.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // never touch other origins (e.g. GitHub links)

  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(req, url));
  } else if (isAsset(url) || url.pathname === '/manifest.webmanifest') {
    event.respondWith(cacheFirst(req));
  }
});

async function handleNavigation(req, url) {
  const pages = await caches.open(PAGES);
  try {
    // Network first with a short timeout: fresh text when online, cached copy when offline or slow.
    const res = await withTimeout(fetch(req), 4000);
    if (res.ok) {
      pages.put(url.pathname, res.clone());
      // Keep a saved copy fresh too (translations get revised).
      caches.open(BOOKS).then(async (b) => {
        if (await b.match(url.pathname)) b.put(url.pathname, res.clone());
      });
    }
    return res;
  } catch (e) {
    const hit = (await pages.match(url.pathname)) || (await caches.match(url.pathname, { ignoreSearch: true }));
    if (hit) return hit;
    const off = await caches.match('/offline/');
    return off || new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreVary: true }); // font requests carry Origin; the precache fetch did not
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(ASSETS)).put(req, res.clone());
  return res;
}

function withTimeout(p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (r) => {
        clearTimeout(t);
        resolve(r);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}
