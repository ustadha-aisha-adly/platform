/* Cache the app shell and book pages so repeat visits are served from the device.
   Added for Aisha's platform copy (GitHub Pages). Purely additive: if this file
   is removed or fails, the site still works from the network. */
const VERSION = 'v1';
const SHELL = 'shell-' + VERSION;
const MEDIA = 'media-' + VERSION;

const SHELL_FILES = [
  './',
  './index.html',
  './bundle.js',
  './bundle.css',
  './shim.js',
  './fonts/melange-grotesk-350.woff2',
  './fonts/melange-grotesk-400.woff2',
  './fonts/melange-grotesk-600.woff2'
];

// Keep the page cache bounded so it never grows without limit on a phone.
async function trim(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
  } catch (e) {}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL)
      .then((cache) => Promise.allSettled(SHELL_FILES.map((f) => cache.add(new Request(f, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== MEDIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // Page loads: try the network first so a new publish lands, fall back to the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  // Book pages and other artwork: cache first, then network; keep what we fetched.
  if (url.pathname.indexOf('/assets/') !== -1) {
    event.respondWith(
      caches.match(request).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(MEDIA).then((cache) =>
              cache.put(request, copy).then(() => trim(MEDIA, 400))
            );
          }
          return response;
        });
      })
    );
    return;
  }

  // Everything else (bundle, css, fonts): serve the cached copy, refresh it in the background.
  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
