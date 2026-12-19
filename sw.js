'use strict';

const V = 'tedy-v2';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './dl.js',
  './manifest.json',
  './logo.svg',
  './404.html'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled(
      SHELL.map(u => c.add(new Request(u, { cache: 'reload' })))
    );
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept video files, streaming manifests, or third-party embed/download hosts
  if (
    /\.(mp4|mkv|webm|m3u8|ts|mpd|avi|mov)(\?|$)/i.test(url.pathname) ||
    /vidsrc|vidlink|vidfast|videasy|bingeapi|2embed|autoembed|moviesapi|multiembed|embed\.su|smashy|vidcore|embedwave|vidora/i.test(url.hostname)
  ) {
    return;
  }

  // Navigations: network first, fallback to cached shell for offline opening
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.ok) {
          const c = await caches.open(V);
          c.put('./index.html', r.clone());
          return r;
        }
        throw new Error('bad-nav');
      } catch {
        return (
          (await caches.match('./index.html')) ||
          (await caches.match('./')) ||
          new Response(
            '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#04120b;color:#95ff50;font-family:sans-serif"><h1>Tedy</h1></body>',
            { headers: { 'Content-Type': 'text/html' } }
          )
        );
      }
    })());
    return;
  }

  // TMDB API: network-first (so movie catalog stays fresh & updated!), fallback to cache if offline
  if (url.hostname === 'api.themoviedb.org') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.ok) {
          const c = await caches.open(V);
          c.put(req, r.clone());
        }
        return r;
      } catch {
        return (await caches.match(req)) || new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } });
      }
    })());
    return;
  }

  // Images: cache-first for fast poster display + offline viewing, refresh in background
  const isImg = req.destination === 'image' || /\.(jpg|jpeg|png|webp|svg|ico)$/i.test(url.pathname);
  if (isImg) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      const net = fetch(req).then(async r => {
        if (r && (r.ok || r.type === 'opaque')) {
          const c = await caches.open(V);
          c.put(req, r.clone());
        }
        return r;
      }).catch(() => null);
      return hit || (await net) || new Response('', { status: 504 });
    })());
    return;
  }

  // Same-origin static assets: network-first with cache fallback so GitHub updates arrive immediately
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.ok) {
          const c = await caches.open(V);
          c.put(req, r.clone());
        }
        return r;
      } catch {
        return (await caches.match(req)) || new Response('', { status: 504 });
      }
    })());
  }
});
