/*
 * Ghost Discipline / SciFe — service worker
 *
 * Strategy:
 *  - App shell documents are precached, then refreshed network-first. A
 *    cached copy is used only when the network is unavailable, so deploys
 *    replace the shell on the next navigation without losing offline access.
 *  - Everything cross-origin (Supabase, Google Fonts, jsDelivr, speech
 *    APIs, etc.) is left completely alone — never intercepted, never
 *    cached — so auth, live data, and voice features always hit the
 *    network as normal.
 *  - Bump CACHE_VERSION on every deploy. The activate step deletes any
 *    cache that doesn't match the current version, so old app shells
 *    never linger and serve stale code.
 */

const CACHE_VERSION = 'gd-shell-v78';
const APP_SHELL = [
  './index.html',
  './app.html',
  './glass-interactions.js',
  './space-background.js',
  './gd-portal-theme.css',
  './gd-portal-theme.js',
  './gd-3d.js',
  './gd-elite-portal.js',
  './gd-studio.js',
  './gd-scife-embed.css',
  './gd-scife-embed.js',
  './gd-additional-features.js',
  './gd-polish.js',
  './gd-trade-import.js',
  './gd-order-scans.js',
  './gd-fullscreen.js',
  './gd-liquid-nav.js',
  './gd-cosmic-refinement.css',
  './gd-reactor.css',
  './gd-reactor.js',
  './space3d/space3d.js',
  './space3d/img/rocket.webp?v=2',
  './space3d/img/comet.webp?v=2',
  './space3d/img/sunrise.webp?v=2',
  './space3d/img/blackhole.webp?v=2',
  './space3d/img/ring.webp?v=2',
  './space3d/img/astronaut.webp?v=2',
  './space3d/img/ascend.webp?v=2',
  './orbit-planet.svg',
  './bg-rocket.webp',
  './bg-alpine.webp?v=2',
  './bg-orbit.webp?v=2',
  './bg-vortex.webp?v=2',
  './gd-colors.js',
  './home',
  './workspace?signin=1',
  './companion?full=1',
  './landing.html',
  './scife.html',
  './manifest.json',
  './scife-manifest.json',
  './ghost-discipline-icon-v5.png',
  './ghost-discipline-icon-maskable-v5.png',
  './favicon-v5.png',
  './ghost-discipline-logo-v4.png',
  './ghost-discipline-logo-sm-v4.png',
  './ghost-discipline-share-v5.png',
  './preview-daily-brief.svg',
  './preview-trade-journal.svg',
  './preview-analytics.svg',
  './preview-scife.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only ever handle same-origin GET requests for the app shell.
  // Everything else (Supabase, CDN scripts, fonts, speech services,
  // POST/PUT calls, etc.) passes straight through to the network
  // untouched — the service worker doesn't intercept it at all.
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  const networkPromise = fetch(req).then((res) => {
    if (res && res.status === 200 && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
    }
    return res;
  });
  if (['document', 'script', 'style'].includes(req.destination)) {
    event.respondWith(networkPromise.catch(async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (req.destination !== 'document') return hit || Response.error();
      return hit || await caches.match('./home') || await caches.match('./index.html');
    }));
    return;
  }
  event.waitUntil(networkPromise.then(() => undefined).catch(() => undefined));
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try { return await networkPromise; }
    catch (error) { return await caches.match('./home') || await caches.match('./index.html'); }
  })());
});

