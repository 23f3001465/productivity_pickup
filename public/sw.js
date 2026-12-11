// Pickup service worker: network-first for pages, cache-first for built assets.
// Keeps the app usable offline. All user data lives in IndexedDB, not here.
const CACHE = "pickup-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.hostname === "api.anthropic.com") return;

  const sameOrigin = url.origin === self.location.origin;
  const isAsset = sameOrigin && /\/assets\//.test(url.pathname);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

  if (isAsset || isFont) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === "opaque") caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })),
    );
    return;
  }
  if (sameOrigin) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./"))),
    );
  }
});
